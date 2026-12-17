"""Unit tests of worker ordering; no live DB or model required."""
from contextlib import contextmanager
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path
from types import ModuleType
from unittest.mock import Mock, patch
import sys
import pytest

@pytest.fixture
def worker():
    modules = {}
    for name, attrs in {
        'psycopg': {'connect': Mock()}, 'psycopg.rows': {'dict_row': object()},
        'pgvector.psycopg': {'register_vector': Mock()},
        'app.database.connection': {'get_database_url': Mock()},
        'app.database.vector_store': {'save_document_chunks': Mock()},
        'app.services.document_extraction': {'extract_document': Mock()},
        'app.services.document_chunking': {'chunk_document': Mock()},
        'app.services.embedding_service': {'generate_embeddings': Mock()},
    }.items():
        m = ModuleType(name)
        for k, v in attrs.items(): setattr(m, k, v)
        modules[name] = m
    spec = spec_from_file_location('worker_under_test', Path(__file__).resolve().parents[1] / 'app/services/document_worker.py')
    mod = module_from_spec(spec)
    with patch.dict(sys.modules, modules): spec.loader.exec_module(mod)
    return mod

class Connection:
    def __init__(self): self.events = []; self.in_tx = False
    @contextmanager
    def transaction(self):
        self.events.append('begin'); self.in_tx = True
        try:
            yield
        except Exception:
            self.events.append('rollback'); raise
        else: self.events.append('commit')
        finally: self.in_tx = False
    def execute(self, sql, params):
        assert self.in_tx
        self.events.append('lock' if 'FOR UPDATE' in sql else 'delete')

JOB = {'id': 8, 'document_id': 1, 'version_id': 3, 'operation': 'MODIFICATION', 'path': 'uploads/documents/fixture.md', 'filename': 'fixture.md'}
ACTIVE = {'status': 'ACTIF', 'latest': 3, 'latest_job': 8}

def setup(worker, tmp_path, states):
    (tmp_path/'fixture.md').write_text('fixture')
    worker.ROOT = tmp_path
    worker.current = Mock(side_effect=states)
    worker.extract_document.return_value = {'status':'SUCCESS'}
    worker.chunk_document.return_value = {'version_id': 3, 'chunks':[{'content':'fixture'}]}
    worker.generate_embeddings.return_value = [[1.0]*384]
    conn = Connection()
    def save(chunks, vectors, *, connection):
        assert connection is conn and conn.in_tx and conn.events[-1]=='lock'
        conn.events.append('save')
        return {'status':'SUCCESS','saved_chunks':1}
    worker.save_document_chunks.side_effect = save
    worker.finish = Mock(side_effect=lambda c,j,error=None: conn.events.append('fail' if error else 'finish'))
    return conn

def test_atomic_success(worker,tmp_path):
    conn=setup(worker,tmp_path,[ACTIVE,ACTIVE]);worker.process(conn,JOB)
    assert conn.events==['begin','lock','save','delete','finish','commit']

@pytest.mark.parametrize('state',[{'status':'SUPPRIME','latest':3,'latest_job':9},{'status':'ACTIF','latest':4,'latest_job':8},{'status':'ACTIF','latest':3,'latest_job':9}])
def test_stale_job_cannot_write(worker,tmp_path,state):
    conn=setup(worker,tmp_path,[ACTIVE,state]);worker.process(conn,JOB)
    worker.save_document_chunks.assert_not_called()
    assert conn.events==['begin','lock','fail','commit']

def test_incomplete_write_rolls_back(worker,tmp_path):
    conn=setup(worker,tmp_path,[ACTIVE,ACTIVE]);worker.save_document_chunks.side_effect=None
    worker.save_document_chunks.return_value={'status':'SUCCESS','saved_chunks':0}
    with pytest.raises(ValueError,match='incomplet'): worker.process(conn,JOB)
    assert conn.events==['begin','lock','rollback'];worker.finish.assert_not_called()

def test_delete_uses_same_document_lock(worker,tmp_path):
    deleted={'status':'SUPPRIME','latest':3,'latest_job':8}
    conn=setup(worker,tmp_path,[deleted,deleted]);worker.process(conn,{**JOB,'operation':'SUPPRESSION'})
    assert conn.events==['begin','lock','delete','finish','commit']
    worker.save_document_chunks.assert_not_called()

def test_pdf_without_text_error(worker,tmp_path):
    conn=setup(worker,tmp_path,[ACTIVE]);worker.extract_document.side_effect=ValueError('No extractable text found.')
    with pytest.raises(ValueError,match='OCR préalable'): worker.process(conn,JOB)
    worker.save_document_chunks.assert_not_called()
