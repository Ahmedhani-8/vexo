import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Store, User, AlertCircle, Users, Package, ShoppingBag, LayoutGrid, Clock } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { useRestaurant } from "@/hooks/use-queries";
import { formatDate, formatCurrency, statusColor } from "@/lib/utils";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/order-status";
import { useDirection } from "@/providers/display-provider";
import { useState } from "react";

export function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const restaurantId = Number(id);
  const { data: restaurant, isLoading, isError, error } = useRestaurant(restaurantId);
  const [activeTab, setActiveTab] = useState("overview");
  const { t, locale, timezone } = useDirection();

  if (isError) {
    return (
      <AppLayout title={t("restaurant_detail")}>
        <Card className="max-w-2xl mx-auto">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <p className="text-lg font-medium">{t("error_load_restaurant")}</p>
            <p className="text-sm text-muted-foreground">{(error as Error)?.message}</p>
            <Button asChild className="mt-4" variant="outline">
              <Link to="/admin/restaurants"><ArrowLeft className="h-4 w-4 mr-2" />{t("button_back_to_restaurants")}</Link>
            </Button>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={t("restaurant_detail")}>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/admin/restaurants"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          {isLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <div className="flex items-center gap-3">
              {restaurant?.logo_url ? (
                <img src={restaurant.logo_url} alt="" className="h-12 w-12 rounded-xl object-cover" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-lg font-bold">
                  {restaurant?.name?.charAt(0)}
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold tracking-tight">{restaurant?.name}</h2>
                <p className="text-sm text-muted-foreground">{restaurant?.slug}</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Store className="h-5 w-5" />{t("section_restaurant_info")}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-5 w-full" />)}
                </div>
              ) : restaurant && (
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div><span className="text-muted-foreground">{t("label_name")}:</span> <span className="font-medium">{restaurant.name}</span></div>
                  <div><span className="text-muted-foreground">{t("label_slug")}:</span> <span className="font-medium">{restaurant.slug}</span></div>
                  <div><span className="text-muted-foreground">{t("label_email")}:</span> <span className="font-medium">{restaurant.email ?? "-"}</span></div>
                  <div><span className="text-muted-foreground">{t("label_phone")}:</span> <span className="font-medium">{restaurant.phone ?? "-"}</span></div>
                  <div><span className="text-muted-foreground">{t("label_city")}:</span> <span className="font-medium">{restaurant.city ?? "-"}</span></div>
                  <div><span className="text-muted-foreground">{t("label_country")}:</span> <span className="font-medium">{restaurant.country ?? "-"}</span></div>
                  <div><span className="text-muted-foreground">{t("label_currency")}:</span> <span className="font-medium">{restaurant.currency}</span></div>
                  <div><span className="text-muted-foreground">{t("label_status")}:</span> <Badge className={statusColor(restaurant.is_active ? "active" : "disabled")}>{restaurant.is_active ? t("status_active") : t("status_disabled")}</Badge></div>
                  <div className="sm:col-span-2"><span className="text-muted-foreground">{t("label_description")}:</span> <span className="font-medium">{restaurant.description ?? "-"}</span></div>
                  <div className="sm:col-span-2"><span className="text-muted-foreground">{t("label_address")}:</span> <span className="font-medium">{restaurant.address ?? "-"}</span></div>
                   <div><span className="text-muted-foreground">{t("label_created")}:</span> <span className="font-medium">{formatDate(restaurant.created_at, locale, timezone)}</span></div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />{t("section_owner")}</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2"><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /></div>
                ) : (
                  <div className="text-sm space-y-1">
                    <p className="font-medium">{restaurant?.owner?.name ?? t("not_available")}</p>
                    <p className="text-muted-foreground">{restaurant?.owner?.email ?? t("not_available")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs>
          <TabsList>
            <TabsTrigger isActive={activeTab === "overview"} onClick={() => setActiveTab("overview")}>{t("tab_overview")}</TabsTrigger>
            <TabsTrigger isActive={activeTab === "tables"} onClick={() => setActiveTab("tables")}>{t("tab_tables")}</TabsTrigger>
            <TabsTrigger isActive={activeTab === "products"} onClick={() => setActiveTab("products")}>{t("tab_products")}</TabsTrigger>
            <TabsTrigger isActive={activeTab === "orders"} onClick={() => setActiveTab("orders")}>{t("tab_orders")}</TabsTrigger>
            <TabsTrigger isActive={activeTab === "employees"} onClick={() => setActiveTab("employees")}>{t("tab_employees")}</TabsTrigger>
          </TabsList>

          <TabsContent hidden={activeTab !== "overview"}>
            <Card>
              <CardContent className="p-6">
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="rounded-lg border p-4 text-center">
                    <p className="text-2xl font-bold">{restaurant?.tables_count ?? 0}</p>
                    <p className="text-sm text-muted-foreground">{t("tab_tables")}</p>
                  </div>
                  <div className="rounded-lg border p-4 text-center">
                    <p className="text-2xl font-bold">{restaurant?.products_count ?? 0}</p>
                    <p className="text-sm text-muted-foreground">{t("tab_products")}</p>
                  </div>
                  <div className="rounded-lg border p-4 text-center">
                    <p className="text-2xl font-bold">{restaurant?.orders_count ?? 0}</p>
                    <p className="text-sm text-muted-foreground">{t("tab_orders")}</p>
                  </div>
                  <div className="rounded-lg border p-4 text-center">
                    <p className="text-2xl font-bold">{restaurant?.employees_count ?? 0}</p>
                    <p className="text-sm text-muted-foreground">{t("tab_employees")}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent hidden={activeTab !== "tables"}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><LayoutGrid className="h-5 w-5" />{t("tab_tables")} ({restaurant?.tables?.length ?? 0})</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                ) : restaurant?.tables && restaurant.tables.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("table_head_table_num")}</TableHead>
                        <TableHead>{t("table_head_name")}</TableHead>
                        <TableHead>{t("table_head_capacity")}</TableHead>
                        <TableHead>{t("table_head_zone")}</TableHead>
                        <TableHead>{t("table_head_status")}</TableHead>
                        <TableHead>{t("label_active")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {restaurant.tables.map((table) => (
                        <TableRow key={table.id}>
                          <TableCell className="font-medium">{table.table_number}</TableCell>
                          <TableCell>{table.name ?? "-"}</TableCell>
                          <TableCell>{table.capacity ?? "-"}</TableCell>
                          <TableCell>{table.zone ?? "-"}</TableCell>
                          <TableCell><Badge className={statusColor(table.status)}>{t(`status_${table.status}` as any)}</Badge></TableCell>
                          <TableCell><Badge variant={table.is_active ? "default" : "secondary"}>{table.is_active ? t("boolean_yes") : t("boolean_no")}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">{t("empty_no_tables_configured")}</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent hidden={activeTab !== "products"}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" />{t("tab_products")} ({restaurant?.products?.length ?? 0})</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                ) : restaurant?.products && restaurant.products.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("table_head_name")}</TableHead>
                        <TableHead>{t("table_head_product_category")}</TableHead>
                        <TableHead>{t("table_head_price")}</TableHead>
                        <TableHead>{t("table_head_available")}</TableHead>
                        <TableHead>{t("table_head_featured")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {restaurant.products.map((product) => (
                        <TableRow key={product.id}>
                          <TableCell className="font-medium">{product.name}</TableCell>
                          <TableCell>{product.category?.name ?? "-"}</TableCell>
                          <TableCell>{formatCurrency(product.price)}</TableCell>
                          <TableCell><Badge variant={product.is_available ? "default" : "secondary"}>{product.is_available ? t("boolean_yes") : t("boolean_no")}</Badge></TableCell>
                          <TableCell>{product.is_featured ? <Badge className="bg-amber-100 text-amber-700">{t("featured")}</Badge> : "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">{t("empty_no_products_configured")}</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent hidden={activeTab !== "orders"}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><ShoppingBag className="h-5 w-5" />{t("section_recent_orders")} ({restaurant?.orders?.length ?? 0})</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                ) : restaurant?.orders && restaurant.orders.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("table_head_order_num")}</TableHead>
                        <TableHead>{t("table_head_customer")}</TableHead>
                        <TableHead>{t("table_head_total")}</TableHead>
                        <TableHead>{t("table_head_order_status")}</TableHead>
                        <TableHead>{t("table_head_payment")}</TableHead>
                        <TableHead>{t("table_head_date")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {restaurant.orders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium">{order.order_number}</TableCell>
                          <TableCell>{order.customer_name ?? "-"}</TableCell>
                          <TableCell>{formatCurrency(order.total)}</TableCell>
                          <TableCell><Badge className={statusColor(order.order_status)}>{orderStatusLabel(t, order.order_status)}</Badge></TableCell>
                          <TableCell><Badge className={statusColor(order.payment_status)}>{paymentStatusLabel(t, order.payment_status)}</Badge></TableCell>
                          <TableCell>{formatDate(order.created_at, locale, timezone)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">{t("empty_no_orders")}</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent hidden={activeTab !== "employees"}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />{t("tab_employees")} ({restaurant?.employees?.length ?? 0})</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                ) : restaurant?.employees && restaurant.employees.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("table_head_name")}</TableHead>
                        <TableHead>{t("label_email")}</TableHead>
                        <TableHead>{t("table_head_job_title")}</TableHead>
                        <TableHead>{t("table_head_status")}</TableHead>
                        <TableHead>{t("table_head_hired_at")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {restaurant.employees.map((emp) => (
                        <TableRow key={emp.id}>
                          <TableCell className="font-medium">{emp.user?.name ?? t("not_available")}</TableCell>
                          <TableCell>{emp.user?.email ?? "-"}</TableCell>
                          <TableCell>{emp.job_title ?? "-"}</TableCell>
                          <TableCell><Badge className={statusColor(emp.status)}>{t(`status_${emp.status}` as any)}</Badge></TableCell>
                          <TableCell>{emp.hired_at ? formatDate(emp.hired_at, locale, timezone) : "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">{t("empty_no_employees")}</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" />{t("section_activity_log")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
            ) : restaurant?.activity_logs && restaurant.activity_logs.length > 0 ? (
              <div className="space-y-3">
                {restaurant.activity_logs.map((log) => (
                  <div key={log.id}>
                    <div className="flex items-center gap-3 text-sm">
                      <div className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-muted-foreground">{formatDate(log.created_at, locale, timezone)}</span>
                      <span className="font-medium">{log.action}</span>
                      {log.entity_type && <span className="text-muted-foreground">{log.entity_type} #{log.entity_id}</span>}
                      {log.actor && <span className="text-muted-foreground">{t("activity_by")} {log.actor.name}</span>}
                    </div>
                    <Separator className="mt-3" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-muted-foreground">{formatDate(restaurant?.created_at ?? "", locale, timezone)}</span>
                  <span>{t("activity_restaurant_created")}</span>
                </div>
                <Separator />
                <p className="text-sm text-muted-foreground text-center py-4">{t("activity_empty_message")}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
