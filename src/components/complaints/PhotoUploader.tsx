import React, { useEffect, useRef, useState } from 'react';
import { Camera, UploadCloud, X, ImagePlus, AlertCircle, RefreshCw, Check } from 'lucide-react';
import { formatBytes } from '../../lib/format';
import { Button } from '../ui/Primitives';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface SelectedPhoto {
  id: string;
  file: File;
  previewUrl: string;
  source: 'gallery' | 'camera';
}

interface PhotoUploaderProps {
  photos: SelectedPhoto[];
  onChange: (photos: SelectedPhoto[]) => void;
  maxFiles?: number;
  label?: string;
  helperText?: string;
}

export function PhotoUploader({
  photos,
  onChange,
  maxFiles = 6,
  label = 'Photographs',
  helperText = 'JPG, JPEG, PNG, or WEBP • Max 5 MB per photo',
}: PhotoUploaderProps) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const mobileCameraRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Revoke object URLs on unmount only via ref tracking
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => {
    return () => {
      stopCameraStream();
      for (const p of photosRef.current) {
        URL.revokeObjectURL(p.previewUrl);
      }
    };
  }, []);

  const stopCameraStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
  };

  const closeCameraModal = () => {
    stopCameraStream();
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedBlob(null);
    setCapturedUrl(null);
    setCameraError(null);
    setCameraModalOpen(false);
  };

  const addFiles = (fileList: FileList | File[], source: 'gallery' | 'camera') => {
    setErrorMsg(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const remaining = maxFiles - photos.length;
    if (remaining <= 0) {
      setErrorMsg(`You can attach up to ${maxFiles} photos.`);
      return;
    }

    const errors: string[] = [];
    const accepted: SelectedPhoto[] = [];

    for (const file of incoming.slice(0, remaining)) {
      if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
        errors.push(`"${file.name}" is not a supported format (use JPG, JPEG, PNG, or WEBP).`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        errors.push(`"${file.name}" (${formatBytes(file.size)}) exceeds the 5 MB limit.`);
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        source,
      });
    }

    if (incoming.length > remaining) {
      errors.push(`Only ${remaining} more photo(s) can be added (maximum ${maxFiles}).`);
    }

    if (errors.length > 0) setErrorMsg(errors.join(' '));
    if (accepted.length > 0) onChange([...photos, ...accepted]);
  };

  const removePhoto = (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    onChange(photos.filter((p) => p.id !== id));
  };

  const handleOpenCamera = async () => {
    setErrorMsg(null);
    // On mobile devices or browsers without getUserMedia, native capture="environment" opens the rear camera cleanly
    const isTouchMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isTouchMobile || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mobileCameraRef.current?.click();
      return;
    }

    setCameraModalOpen(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraError(
        'Camera access was blocked or unavailable. You can use the "Upload from Device" button below or grant browser camera permission.'
      );
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        setCapturedBlob(blob);
        setCapturedUrl(URL.createObjectURL(blob));
      },
      'image/jpeg',
      0.9
    );
  };

  const useCapturedPhoto = () => {
    if (!capturedBlob) return;
    const file = new File([capturedBlob], `park-camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
    addFiles([file], 'camera');
    closeCameraModal();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-[#1F2937]">{label}</p>
          <p className="text-xs text-gray-500">
            {helperText} • {photos.length}/{maxFiles} attached
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Camera className="h-4 w-4" />}
            onClick={handleOpenCamera}
            disabled={photos.length >= maxFiles}
          >
            Take Photo
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<ImagePlus className="h-4 w-4" />}
            onClick={() => galleryRef.current?.click()}
            disabled={photos.length >= maxFiles}
          >
            Choose from Gallery
          </Button>
        </div>
      </div>

      {/* Hidden inputs for gallery multi-select and native mobile camera capture */}
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files, 'gallery');
          e.target.value = '';
        }}
      />
      <input
        ref={mobileCameraRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files, 'camera');
          e.target.value = '';
        }}
      />

      {/* Drag & drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files) addFiles(e.dataTransfer.files, 'gallery');
        }}
        onClick={() => {
          if (photos.length < maxFiles) galleryRef.current?.click();
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          isDragging
            ? 'border-[#166534] bg-[#DCFCE7]/70'
            : 'border-green-200 bg-[#F0FDF4]/60 hover:border-[#22C55E] hover:bg-[#DCFCE7]/30'
        }`}
      >
        <UploadCloud className="mb-2 h-7 w-7 text-[#166534]" />
        <p className="text-sm font-medium text-[#14532D]">
          Drag & drop park photos here, or tap to browse
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Use <strong>Take Photo</strong> on mobile to open your camera directly
        </p>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Previews */}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative overflow-hidden rounded-xl border border-green-200 bg-white shadow-xs"
            >
              <img
                src={photo.previewUrl}
                alt={photo.file.name}
                className="h-32 w-full object-cover"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removePhoto(photo.id);
                }}
                aria-label={`Remove ${photo.file.name}`}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600/90 text-white shadow transition hover:bg-red-700"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 text-[11px] text-gray-600">
                <span className="truncate font-medium">{photo.file.name}</span>
                <span className="shrink-0 text-gray-400">{formatBytes(photo.file.size)}</span>
              </div>
              {photo.source === 'camera' && (
                <span className="absolute left-2 top-2 rounded-full bg-[#14532D]/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Camera
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Desktop live WebRTC camera capture modal */}
      {cameraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14532D]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-green-100 px-5 py-3.5">
              <h3 className="text-base font-bold text-[#14532D]">Capture Photograph</h3>
              <button
                onClick={closeCameraModal}
                className="rounded-lg p-1 text-gray-500 hover:bg-[#F0FDF4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              {cameraError ? (
                <div className="space-y-4 text-center">
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    {cameraError}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      closeCameraModal();
                      mobileCameraRef.current?.click();
                    }}
                  >
                    Upload from Device Instead
                  </Button>
                </div>
              ) : capturedUrl ? (
                <div className="space-y-4">
                  <img
                    src={capturedUrl}
                    alt="Captured preview"
                    className="max-h-80 w-full rounded-xl object-contain bg-black"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      icon={<RefreshCw className="h-4 w-4" />}
                      onClick={() => {
                        URL.revokeObjectURL(capturedUrl);
                        setCapturedUrl(null);
                        setCapturedBlob(null);
                      }}
                    >
                      Retake
                    </Button>
                    <Button icon={<Check className="h-4 w-4" />} onClick={useCapturedPhoto}>
                      Attach Photo
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="max-h-80 w-full rounded-xl bg-[#0F2418] object-cover"
                  />
                  <div className="flex justify-center">
                    <Button size="lg" icon={<Camera className="h-5 w-5" />} onClick={captureFrame}>
                      Capture Snapshot
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
