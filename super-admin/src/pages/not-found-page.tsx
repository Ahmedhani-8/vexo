import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Home } from "lucide-react";
import { useDirection } from "@/providers/display-provider";

export function NotFoundPage() {
  const { t } = useDirection();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="max-w-md text-center">
        <CardContent className="py-12 px-8">
          <div className="mb-4 text-6xl font-bold text-muted-foreground/30">404</div>
          <h1 className="text-xl font-semibold">{t('error_404_title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('error_404_desc')}
          </p>
          <Button asChild className="mt-6">
            <Link to="/dashboard">
              <Home className="mr-2 h-4 w-4" />
              {t('button_back_to_dashboard')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
