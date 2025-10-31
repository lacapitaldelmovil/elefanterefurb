import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";

// Uppy styles are imported via CDN in index.css
// import "@uppy/core/dist/style.css";
// import "@uppy/dashboard/dist/style.css";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  allowedFileTypes?: string[];
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  buttonVariant?: "default" | "outline" | "secondary" | "ghost" | "link" | "destructive";
  children: ReactNode;
}

export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  allowedFileTypes,
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  buttonVariant = "outline",
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
        allowedFileTypes,
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: async (file) => {
          try {
            console.log('📤 Obteniendo parámetros de subida para:', file.name);
            const params = await onGetUploadParameters();
            console.log('✅ Parámetros obtenidos, subiendo archivo...');
            return params;
          } catch (error) {
            console.error('❌ Error obteniendo parámetros de subida:', error);
            throw error;
          }
        },
      })
      .on("upload", () => {
        console.log('📤 Iniciando subida...');
      })
      .on("upload-success", (file, response) => {
        console.log('✅ Archivo subido exitosamente:', file?.name);
        console.log('   Response:', response);
      })
      .on("upload-error", (file, error) => {
        console.error('❌ Error subiendo archivo:', file?.name, error);
      })
      .on("complete", (result) => {
        console.log('🎉 Subida completa. Exitosos:', result.successful?.length, 'Fallidos:', result.failed?.length);
        onComplete?.(result);
        setShowModal(false);
      })
      .on("error", (error) => {
        console.error('❌ Error general de Uppy:', error);
      })
  );

  return (
    <div>
      <Button 
        type="button"
        onClick={() => setShowModal(true)} 
        className={buttonClassName}
        variant={buttonVariant}
      >
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
      />
    </div>
  );
}
