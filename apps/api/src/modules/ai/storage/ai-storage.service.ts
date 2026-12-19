import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as Minio from "minio";
import type { AppEnv } from "../../../config/env.schema";

export interface UploadKnowledgeArtifactInput {
  tenantId: string;
  documentId: string;
  title: string;
  content: string;
  mimeType: string;
}

export interface UploadedKnowledgeArtifact {
  bucket: string;
  objectKey: string;
  byteSize: number;
}

@Injectable()
export class AiStorageService {
  private readonly logger = new Logger(AiStorageService.name);
  private readonly client: Minio.Client;
  private readonly bucket: string;
  private bucketVerified = false;

  constructor(private readonly configService: ConfigService<AppEnv, true>) {
    this.bucket = this.configService.get("MINIO_BUCKET", { infer: true });
    this.client = new Minio.Client({
      endPoint: this.configService.get("MINIO_ENDPOINT", { infer: true }),
      port: this.configService.get("MINIO_PORT", { infer: true }),
      useSSL: this.configService.get("MINIO_USE_SSL", { infer: true }),
      accessKey: this.configService.get("MINIO_ACCESS_KEY", { infer: true }),
      secretKey: this.configService.get("MINIO_SECRET_KEY", { infer: true }),
    });
  }

  private async ensureBucket(): Promise<void> {
    if (this.bucketVerified) {
      return;
    }

    try {
      const exists = await this.client.bucketExists(this.bucket);
      if (!exists) {
        await this.client.makeBucket(this.bucket);
        this.logger.log(`Created MinIO bucket '${this.bucket}'.`);
      }
      this.bucketVerified = true;
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown MinIO error";
      this.logger.error(`MinIO bucket verification failed for '${this.bucket}': ${reason}`);
      throw new ServiceUnavailableException({
        code: "STORAGE_UNAVAILABLE",
        message: "MinIO object storage is unavailable",
      });
    }
  }

  private buildObjectKey(input: UploadKnowledgeArtifactInput): string {
    const slug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "document";
    const extension = input.mimeType === "text/markdown" ? "md" : "txt";
    return `tenants/${input.tenantId}/ai/documents/${input.documentId}/${slug}.${extension}`;
  }

  async uploadKnowledgeDocument(
    input: UploadKnowledgeArtifactInput,
  ): Promise<UploadedKnowledgeArtifact> {
    await this.ensureBucket();

    const objectKey = this.buildObjectKey(input);
    const buffer = Buffer.from(input.content, "utf8");

    try {
      await this.client.putObject(this.bucket, objectKey, buffer, buffer.byteLength, {
        "Content-Type": `${input.mimeType}; charset=utf-8`,
        "X-Amz-Meta-Tenant-Id": input.tenantId,
        "X-Amz-Meta-Document-Id": input.documentId,
      });

      return {
        bucket: this.bucket,
        objectKey,
        byteSize: buffer.byteLength,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown MinIO upload error";
      this.logger.error(`Failed uploading '${objectKey}' to MinIO: ${reason}`);
      throw new ServiceUnavailableException({
        code: "STORAGE_UPLOAD_FAILED",
        message: "Failed to persist knowledge document in MinIO object storage",
      });
    }
  }
}
