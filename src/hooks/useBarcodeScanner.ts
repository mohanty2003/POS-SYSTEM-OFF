import { useEffect, useRef } from 'react';

interface BarcodeScannerOptions {
  onScan: (barcode: string) => void;
  minLength?: number;
  maxLength?: number;
  timeout?: number;
  enabled?: boolean;
}

export function useBarcodeScanner({
  onScan,
  minLength = 3,
  maxLength = 50,
  timeout = 100,
  enabled = true,
}: BarcodeScannerOptions) {
  const barcodeRef = useRef('');
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if user is typing in an input, textarea, or contenteditable
      const target = event.target as HTMLElement;
      const tagName = target.tagName.toLowerCase();
      const isEditable = target.isContentEditable || 
        tagName === 'input' || 
        tagName === 'textarea' || 
        tagName === 'select';

      // Allow barcode scanning even in inputs with specific data attributes
      const allowBarcode = target.getAttribute('data-barcode-input') === 'true';
      
      if (isEditable && !allowBarcode) return;

      const currentTime = Date.now();
      const timeDiff = currentTime - lastKeyTimeRef.current;

      // If Enter key is pressed, process the barcode
      if (event.key === 'Enter' && barcodeRef.current.length >= minLength) {
        event.preventDefault();
        const barcode = barcodeRef.current;
        barcodeRef.current = '';
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        onScan(barcode);
        return;
      }

      // If too much time has passed, reset the barcode
      if (timeDiff > timeout) {
        barcodeRef.current = '';
      }

      // Add character to barcode if it's a printable character
      if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
        barcodeRef.current += event.key;
        lastKeyTimeRef.current = currentTime;

        // Limit barcode length
        if (barcodeRef.current.length > maxLength) {
          barcodeRef.current = barcodeRef.current.slice(-maxLength);
        }

        // Clear timeout if exists
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        // Set timeout to reset barcode if no more keys are pressed
        timeoutRef.current = setTimeout(() => {
          if (barcodeRef.current.length >= minLength) {
            const barcode = barcodeRef.current;
            barcodeRef.current = '';
            onScan(barcode);
          } else {
            barcodeRef.current = '';
          }
        }, timeout);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [onScan, minLength, maxLength, timeout, enabled]);
}
