
import {
  Injectable,
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from "@nestjs/common";

import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatRequest {
  conversation_id: number;
  message: string;
  history: ChatMessage[];
}

export interface AiChatResponse {
  response: string;
  model: string;
  status: "answered" | "insufficient_evidence";
  sources: {
    document_id: number;
    version_id: number;
    document_version: number;
    chunk_index: number;
    title: string;
    page: number | null;
    establishment: string | null;
    excerpt: string;
    score: number;
  }[];
}

@Injectable()
export class AiService {
  private readonly aiServiceUrl: string;
  private readonly timeoutMs: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.aiServiceUrl = (
      this.configService.get<string>("AI_SERVICE_URL") ??
      "http://localhost:8000"
    ).replace(/\/+$/, "");

    const configuredTimeout = Number(
      this.configService.get<string>("AI_SERVICE_TIMEOUT_MS") ??
      120000,
    );

    this.timeoutMs =
      Number.isFinite(configuredTimeout) && configuredTimeout > 0
        ? configuredTimeout
        : 120000;
  }

  async generateResponse(
    request: AiChatRequest,
  ): Promise<AiChatResponse> {

    let data: AiChatResponse;

    try {
      const result = await firstValueFrom(
        this.httpService.post<AiChatResponse>(
          `${this.aiServiceUrl}/api/v1/chat`,
          request,
          {
            timeout: this.timeoutMs,
          },
        ),
      );

      data = result.data;

    } catch (error: unknown) {

      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ECONNABORTED"
      ) {
        throw new GatewayTimeoutException(
          "AI service response timed out.",
        );
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
      ) {
        throw new BadGatewayException(
          "AI service returned an error.",
        );
      }

      throw new ServiceUnavailableException(
        "Cannot connect to AI service.",
      );
    }

    if (
      !data ||
      typeof data.response !== "string" ||
      data.response.trim().length === 0
    ) {
      throw new BadGatewayException(
        "AI service returned an empty response.",
      );
    }

    if (
      typeof data.model !== "string" ||
      data.model.trim().length === 0
    ) {
      throw new BadGatewayException(
        "AI service returned an invalid model identifier.",
      );
    }

    return {
      response: data.response.trim(),
      model: data.model,
      status: data.status,
      sources: data.sources ?? [],
    };
  }

  async processDocument(
    documentId: number,
    versionId: number,
    filename: string,
    fileBuffer: Buffer,
    mimetype: string,
  ): Promise<Record<string, unknown>> {
    const formData = new FormData();

    const fileBlob = new Blob(
      [new Uint8Array(fileBuffer)],
      { type: mimetype },
    );

    formData.append("file", fileBlob, filename);
    formData.append("document_id", String(documentId));
    formData.append("version_id", String(versionId));

    try {
      const result = await firstValueFrom(
        this.httpService.post<Record<string, unknown>>(
          `${this.aiServiceUrl}/api/v1/documents/process`,
          formData,
          {
            timeout: this.timeoutMs,
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
          },
        ),
      );

      return result.data;

    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ECONNABORTED"
      ) {
        throw new GatewayTimeoutException(
          "Document processing timed out.",
        );
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
      ) {
        throw new BadGatewayException(
          "AI service failed to process the document.",
        );
      }

      throw new ServiceUnavailableException(
        "Cannot connect to AI service for document processing.",
      );
    }
  }

}
