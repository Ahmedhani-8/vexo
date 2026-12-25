import { useEffect, useState } from "react";
import { api } from "@/api/client";

type PaymentReceiptImageProps = {
  url: string;
  alt: string;
  className?: string;
};

export function PaymentReceiptImage({ url, alt, className }: PaymentReceiptImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const load = async () => {
      try {
        const parsed = new URL(url, window.location.origin);
        const apiPrefix = "/api/v1";
        const path = parsed.pathname.startsWith(apiPrefix)
          ? parsed.pathname.slice(apiPrefix.length) + parsed.search
          : parsed.pathname + parsed.search;
        const response = await api.get<Blob>(path, { responseType: "blob" });
        createdUrl = URL.createObjectURL(response.data);
        if (active) setObjectUrl(createdUrl);
      } catch {
        if (active) setObjectUrl(null);
      }
    };

    void load();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [url]);

  if (!objectUrl) return null;

  return (
    <a href={objectUrl} target="_blank" rel="noreferrer" className="block">
      <img src={objectUrl} alt={alt} className={className} />
    </a>
  );
}
