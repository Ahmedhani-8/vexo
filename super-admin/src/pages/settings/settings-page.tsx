import { useState, useEffect, useRef } from "react";
import { Loader2, Save, AlertCircle, Upload, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlatformSettings, useUpdateSettings, useUploadPlatformLogo, useDeletePlatformLogo } from "@/hooks/use-queries";
import { getErrorMessage } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";

function LogoUploadCard() {
  const { platformLogoUrl } = useDirection();
  const uploadLogo = useUploadPlatformLogo();
  const deleteLogo = useDeletePlatformLogo();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const currentLogo = preview || platformLogoUrl;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
    uploadLogo.mutate(file, {
      onSuccess: () => setPreview(null),
      onError: () => setPreview(null),
    });
  };

  const handleRemove = () => {
    setPreview(null);
    deleteLogo.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Logo</CardTitle>
        <CardDescription>Upload a logo to replace the default branding across the platform.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-muted flex items-center justify-center">
            {currentLogo && !imgError ? (
              <img
                src={currentLogo}
                alt="Platform logo"
                className="h-full w-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <span className="text-2xl font-bold text-muted-foreground">V</span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadLogo.isPending}
              >
                {uploadLogo.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {currentLogo ? "Change Logo" : "Upload Logo"}
              </Button>
              {currentLogo && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRemove}
                  disabled={deleteLogo.isPending}
                >
                  {deleteLogo.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">PNG, JPG, JPEG, SVG up to 2MB</p>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/svg+xml"
          className="hidden"
          onChange={handleFileChange}
        />
        {uploadLogo.isError && (
          <p className="text-xs text-destructive">{getErrorMessage(uploadLogo.error, "Upload failed.")}</p>
        )}
      </CardContent>
    </Card>
  );
}

function SettingsGroup({ title, description, settings, onUpdate, isPending }: {
  title: string;
  description: string;
  settings: { key: string; label: string; type: string; value: string | null; description?: string | null }[];
  onUpdate: (data: Record<string, string>) => void;
  isPending: boolean;
}) {
  const [localValues, setLocalValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const vals: Record<string, string> = {};
    settings.forEach((s) => { vals[s.key] = s.value ?? ""; });
    setLocalValues(vals);
  }, [settings]);

  const handleChange = (key: string, value: string) => {
    setLocalValues((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {settings.map((s) => (
          <div key={s.key} className="space-y-2">
            <Label>{s.label}</Label>
            {s.type === "boolean" ? (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={localValues[s.key] === "1" || localValues[s.key] === "true"}
                  onChange={(e) => handleChange(s.key, e.target.checked ? "1" : "0")}
                  className="h-4 w-4 rounded"
                />
                <span className="text-sm">{localValues[s.key] === "1" || localValues[s.key] === "true" ? "Enabled" : "Disabled"}</span>
              </div>
            ) : s.type === "textarea" ? (
              <textarea
                value={localValues[s.key] ?? ""}
                onChange={(e) => handleChange(s.key, e.target.value)}
                className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            ) : s.type === "password" ? (
              <Input
                type="password"
                value={localValues[s.key] ?? ""}
                onChange={(e) => handleChange(s.key, e.target.value)}
              />
            ) : s.type === "number" ? (
              <Input
                type="number"
                value={localValues[s.key] ?? ""}
                onChange={(e) => handleChange(s.key, e.target.value)}
              />
            ) : (
              <Input
                value={localValues[s.key] ?? ""}
                onChange={(e) => handleChange(s.key, e.target.value)}
              />
            )}
            {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
          </div>
        ))}
        <div className="pt-2">
          <Button onClick={() => onUpdate(localValues)} disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <Save className="h-4 w-4" />
            {title}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SettingsPage() {
  const { data: settings, isLoading, isError, error, refetch } = usePlatformSettings();
  const updateSettings = useUpdateSettings();
  const { t } = useDirection();

  const groups = [
    { key: "general", title: t('group_general'), description: t('group_general_desc') },
    { key: "smtp", title: t('group_smtp'), description: t('group_smtp_desc') },
    { key: "storage", title: t('group_storage'), description: t('group_storage_desc') },
    { key: "stripe", title: t('group_stripe'), description: t('group_stripe_desc') },
    { key: "paypal", title: t('group_paypal'), description: t('group_paypal_desc') },
  ];

  const handleUpdateGroup = async (_groupKey: string, values: Record<string, string>) => {
    await updateSettings.mutateAsync({ settings: values });
  };

  return (
    <AppLayout title="Settings">
      <div className="space-y-6 max-w-2xl">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t('settings_title')}</h2>
          <p className="text-sm text-muted-foreground">{t('settings_subtitle')}</p>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {getErrorMessage(error, t('error_load_settings'))}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        {updateSettings.isSuccess && (
          <Alert variant="success">
            <AlertDescription>{t('success_settings_saved')}</AlertDescription>
          </Alert>
        )}

        {updateSettings.isError && (
          <Alert variant="destructive">
            <AlertDescription>{getErrorMessage(updateSettings.error, t('error_save_settings'))}</AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-4">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <LogoUploadCard />
            {groups.map((group) => {
              const groupSettings = (settings ?? []).filter((s) => s.group === group.key);
              if (groupSettings.length === 0) return null;
              return (
                <SettingsGroup
                  key={group.key}
                  title={group.title}
                  description={group.description}
                  settings={groupSettings.map((s) => ({
                    key: s.key,
                    label: s.label,
                    type: s.type,
                    value: s.value,
                    description: (s as { description?: string | null }).description ?? null,
                  }))}
                  onUpdate={(values) => handleUpdateGroup(group.key, values)}
                  isPending={updateSettings.isPending}
                />
              );
            })}
            {(!settings || settings.length === 0) && (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <p className="text-lg font-medium">{t('empty_no_settings')}</p>
                  <p className="text-sm text-muted-foreground">{t('empty_settings_desc')}</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
