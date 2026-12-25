import {useEffect, useState} from 'react';
import QRCode from 'qrcode';

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
  onDataUrl?: (url: string) => void;
}

/**
 * Generates a real, high-contrast scannable QR code (Obsidian #1C1C1A on Linen #F0EEDF)
 * optimized for optical scanning at dark concert venues.
 */
export function QrCodeDisplay({
  value,
  size = 220,
  label = 'Ticket QR code',
  className = '',
  onDataUrl,
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: Math.max(size * 2, 360),
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#1C1C1A',
        light: '#F0EEDF',
      },
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        setError('');
        onDataUrl?.(url);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to render QR code.');
      });
    return () => {
      active = false;
    };
  }, [value, size, onDataUrl]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F0EEDF] text-xs text-[#1C1C1A] border border-[#1C1C1A]/20 ${className}`}
        style={{width: size, height: size}}
      >
        {error}
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`animate-pulse bg-[#F0EEDF] border border-[#1C1C1A]/15 ${className}`}
        style={{width: size, height: size}}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={label}
      width={size}
      height={size}
      className={`block bg-[#F0EEDF] ${className}`}
      style={{width: size, height: size}}
    />
  );
}
