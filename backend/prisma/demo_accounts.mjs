// Public fixture accounts for local team development only.
import pg from 'pg';
import bcrypt from 'bcryptjs';
const url = new URL(process.env.DATABASE_URL);
if (process.env.SC_TEAM_DEMO !== '1' || process.env.NODE_ENV !== 'development' || url.hostname !== 'postgres' || !['','5432'].includes(url.port) || decodeURIComponent(url.pathname.slice(1)) !== 'smartcampus') throw Error('Base locale de démonstration team.py attendue.');
if (!['--apply','--check'].includes(process.argv[2])) throw Error('Mode --apply ou --check requis.');
const apply = process.argv[2] === '--apply';
const accounts = [
  {email:'test@gmail.com',password:'test2026a',role:'CANDIDAT',nom:'Test',prenom:'Demo'},
  {email:'admin@smartcampus.tn',password:'admin123456789@',role:'ADMIN',nom:'Admin',prenom:'SmartCampus'},
  ...['IIT','ISA','ISB'].map(code=>({email:`responsable.nau.${code.toLowerCase()}@gmail.com`,password:'Demo@2026!',role:'RESPONSABLE',nom:'Responsable_NAU',prenom:code,code}))
];
const db = new pg.Client({connectionString:url.href});
await db.connect();
try {
  await db.query(apply?'BEGIN':'BEGIN READ ONLY');
  for (const a of accounts) {
    let establishment;
    if(a.code){
      const e=await db.query('SELECT id FROM etablissements WHERE code=$1',[a.code]);
      if(e.rowCount!==1) throw Error('Établissement absent : '+a.code);
      establishment=e.rows[0].id;
    }
    const found=await db.query('SELECT id,role,"passwordHash" FROM users WHERE email=$1'+(apply?' FOR UPDATE':''),[a.email]);
    let u=found.rows[0];
    if(!u){
      if(!apply) throw Error('Compte absent : '+a.email);
      const created=await db.query('INSERT INTO users (email,"passwordHash",role,nom,prenom,"updatedAt") VALUES ($1,$2,$3,$4,$5,NOW()) RETURNING id,role,"passwordHash"',[a.email,await bcrypt.hash(a.password,12),a.role,a.nom,a.prenom]);
      u=created.rows[0];
      if(a.role==='CANDIDAT') await db.query('INSERT INTO candidats ("userId","updatedAt") VALUES ($1,NOW())',[u.id]);
      if(a.code) await db.query('INSERT INTO responsables ("userId","etablissementId",fonction,service,"updatedAt") VALUES ($1,$2,$3,$4,NOW())',[u.id,establishment,'Responsable_NAU','NAU']);
    }
    if(u.role!==a.role) throw Error('Rôle incompatible : '+a.email);
    const c=await db.query('SELECT id FROM candidats WHERE "userId"=$1',[u.id]);
    const r=await db.query('SELECT "etablissementId" FROM responsables WHERE "userId"=$1',[u.id]);
    if(c.rowCount!==(a.role==='CANDIDAT'?1:0) || r.rowCount!==(a.code?1:0) || (a.code && r.rows[0].etablissementId!==establishment)) throw Error('Profil ou établissement incompatible : '+a.email);
    if(!await bcrypt.compare(a.password,u.passwordHash)){
      if(!apply) throw Error('Mot de passe différent : '+a.email);
      await db.query('UPDATE users SET "passwordHash"=$1,"updatedAt"=NOW() WHERE id=$2',[await bcrypt.hash(a.password,12),u.id]);
    }
  }
  await db.query('COMMIT');
  console.log(apply?'OK : 5 comptes de démonstration configurés.':'OK : 5 comptes de démonstration vérifiés.');
} catch(e){await db.query('ROLLBACK');throw e;} finally{await db.end();}
