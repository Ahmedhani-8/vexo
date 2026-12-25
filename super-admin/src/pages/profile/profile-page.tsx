import { useState, useRef } from "react";
import { User, Lock, Loader2, Upload, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth";
import { api } from "@/api/client";
import { useDirection } from "@/providers/display-provider";
import { useUploadAvatar, useDeleteAvatar } from "@/hooks/use-queries";

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t } = useDirection();
  const uploadAvatar = useUploadAvatar();
  const deleteAvatar = useDeleteAvatar();

  const currentAvatar = preview || user?.avatar_url;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
    uploadAvatar.mutate(file, {
      onSuccess: (data) => {
        setPreview(null);
        if (user) {
          setUser({ ...user, avatar_url: data.avatar_url });
        }
      },
      onError: () => setPreview(null),
    });
  };

  const handleRemoveAvatar = () => {
    setPreview(null);
    deleteAvatar.mutate(undefined, {
      onSuccess: () => {
        if (user) {
          setUser({ ...user, avatar_url: null });
        }
      },
    });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError(t('error_passwords_mismatch'));
      return;
    }

    if (newPassword.length < 8) {
      setError(t('error_password_length'));
      return;
    }

    setLoading(true);
    try {
      await api.put("/auth/password", {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setSuccess(t('success_password_updated'));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message ?? t('error_password_update'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout title="Profile">
      <div className="space-y-6 max-w-2xl">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t('profile_title')}</h2>
          <p className="text-sm text-muted-foreground">{t('profile_subtitle')}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />Profile Picture</CardTitle>
            <CardDescription>Upload a profile picture. This will be shown across the platform.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage
                  src={currentAvatar ?? undefined}
                  alt={user?.name}
                />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-medium">
                  {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadAvatar.isPending}
                  >
                    {uploadAvatar.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {currentAvatar ? "Change Photo" : "Upload Photo"}
                  </Button>
                  {currentAvatar && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRemoveAvatar}
                      disabled={deleteAvatar.isPending}
                    >
                      {deleteAvatar.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">PNG, JPG, JPEG up to 2MB</p>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              className="hidden"
              onChange={handleFileChange}
            />
            {(uploadAvatar.isError || deleteAvatar.isError) && (
              <p className="text-xs text-destructive">
                {(uploadAvatar.error as { response?: { data?: { message?: string } } })?.response?.data?.message
                  ?? (deleteAvatar.error as { response?: { data?: { message?: string } } })?.response?.data?.message
                  ?? "Operation failed."}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />{t('section_account_information')}</CardTitle>
            <CardDescription>{t('section_account_details_desc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t('label_name')}</Label>
                <p className="text-sm font-medium">{user?.name ?? "-"}</p>
              </div>
              <div className="space-y-1">
                <Label>{t('label_email')}</Label>
                <p className="text-sm font-medium">{user?.email ?? "-"}</p>
              </div>
              <div className="space-y-1">
                <Label>{t('label_phone')}</Label>
                <p className="text-sm font-medium">{user?.phone ?? "-"}</p>
              </div>
              <div className="space-y-1">
                <Label>{t('label_roles')}</Label>
                <p className="text-sm font-medium">{user?.roles?.join(", ") ?? "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5" />{t('section_change_password')}</CardTitle>
            <CardDescription>{t('section_change_password_desc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {success && (
              <Alert variant="success" className="mb-4">
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('label_current_password')}</Label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>{t('label_new_password')}</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t('label_confirm_new_password')}</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <div className="pt-2">
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('button_update_password')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
