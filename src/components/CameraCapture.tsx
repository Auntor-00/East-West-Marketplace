'use client';

import { useRef, useState, useCallback } from 'react';
import { Camera, RotateCcw, Check, X } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageDataUrl: string) => void;
  onCancel?: () => void;
  label?: string;
}

export default function CameraCapture({ onCapture, onCancel, label = 'Take Photo' }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setStream(mediaStream);
      setIsActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setError(
        'Unable to access camera. Please ensure camera permissions are granted and you are using HTTPS.'
      );
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsActive(false);
  }, [stream]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedImage(imageDataUrl);
      stopCamera();
    }
  }, [stopCamera]);

  const retake = useCallback(() => {
    setCapturedImage(null);
    startCamera();
  }, [startCamera]);

  const confirmPhoto = useCallback(() => {
    if (capturedImage) {
      onCapture(capturedImage);
      setCapturedImage(null);
    }
  }, [capturedImage, onCapture]);

  const switchCamera = useCallback(() => {
    stopCamera();
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
    setTimeout(() => startCamera(), 100);
  }, [stopCamera, startCamera]);

  const handleCancel = () => {
    stopCamera();
    setCapturedImage(null);
    if (onCancel) onCancel();
  };

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <Camera className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-700 text-sm mb-3">{error}</p>
        <button
          onClick={() => { setError(null); startCamera(); }}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (capturedImage) {
    return (
      <div className="relative rounded-xl overflow-hidden">
        <img src={capturedImage} alt="Captured" className="w-full rounded-xl" />
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
          <button
            onClick={retake}
            className="flex items-center gap-2 px-4 py-2 bg-white/90 backdrop-blur rounded-lg text-gray-700 shadow-lg hover:bg-white"
          >
            <RotateCcw className="w-4 h-4" />
            Retake
          </button>
          <button
            onClick={confirmPhoto}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg shadow-lg hover:bg-green-700"
          >
            <Check className="w-4 h-4" />
            Use Photo
          </button>
        </div>
      </div>
    );
  }

  if (isActive) {
    return (
      <div className="relative rounded-xl overflow-hidden bg-black">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full rounded-xl"
        />
        <canvas ref={canvasRef} className="hidden" />
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
          <button
            onClick={handleCancel}
            className="p-3 bg-white/20 backdrop-blur rounded-full text-white hover:bg-white/30"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            onClick={capturePhoto}
            className="p-4 bg-white rounded-full shadow-lg hover:scale-105 transition-transform"
          >
            <Camera className="w-6 h-6 text-gray-800" />
          </button>
          <button
            onClick={switchCamera}
            className="p-3 bg-white/20 backdrop-blur rounded-full text-white hover:bg-white/30"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={startCamera}
      className="w-full border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-ewu-blue hover:bg-blue-50 transition-colors group"
    >
      <Camera className="w-12 h-12 text-gray-400 group-hover:text-ewu-blue mx-auto mb-3" />
      <p className="text-gray-600 group-hover:text-ewu-blue font-medium">{label}</p>
      <p className="text-gray-400 text-sm mt-1">Click to open camera and take a live photo</p>
    </button>
  );
}
