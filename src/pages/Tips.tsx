import { useEffect, useState } from "react";
import { Plus, Eye, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RestaurantService, type Restaurant } from "@/services";
import { CalculationService, type TipCalculation } from "@/services";

export function Tips() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [tips, setTips] = useState<TipCalculation[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTips: 0,
    avgTip: 0,
    totalVisits: 0,
  });

  const [selectedRestaurantFilter, setSelectedRestaurantFilter] = useState<
    number | null
  >(null);

  const [isCalculateSheetOpen, setIsCalculateSheetOpen] = useState(false);
  const [isViewSheetOpen, setIsViewSheetOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedTip, setSelectedTip] = useState<TipCalculation | null>(null);

  const [formData, setFormData] = useState({
    restaurantId: "",
    billAmount: "",
    numberOfPeople: "",
  });

  const filteredTips = selectedRestaurantFilter
    ? tips.filter((t) => t.restaurantId === selectedRestaurantFilter)
    : tips;

  const selectedRestaurantForCalc = restaurants.find(
    (r) => r.id === Number(formData.restaurantId),
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const restaurantService = new RestaurantService();
      const calcService = new CalculationService();

      const [restaurantData, tipsData] = await Promise.all([
        restaurantService.findAll(),
        calcService.findAll(),
      ]);

      setRestaurants(restaurantData);
      setTips(tipsData);

      const totalTips = tipsData.reduce((sum, t) => sum + t.totalTip, 0);
      const totalVisits = tipsData.length;
      const avgTip = totalVisits > 0 ? totalTips / totalVisits : 0;

      setStats({ totalTips, avgTip, totalVisits });
    } catch (error) {
      console.error("Failed to load tips:", error);
      toast.error("Failed to load tips. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const run = async () => {
      await loadData();
    };
    void run();
  }, []);

  // Calculate & save new tip
  const handleCalculateTip = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.restaurantId ||
      !formData.billAmount ||
      !formData.numberOfPeople
    ) {
      toast.warning("Please fill all required fields");
      return;
    }

    const restaurant = restaurants.find(
      (r) => r.id === Number(formData.restaurantId),
    );
    if (!restaurant) {
      toast.error("Selected restaurant not found");
      return;
    }

    const billAmount = Number(formData.billAmount);
    const numberOfPeople = Number(formData.numberOfPeople);

    if (billAmount <= 0) {
      toast.warning("Bill amount must be greater than 0");
      return;
    }
    if (numberOfPeople < 1) {
      toast.warning("Number of people must be at least 1");
      return;
    }

    const tipPercentage = restaurant.tipPercentage;
    const totalTip = billAmount * (tipPercentage / 100);
    const totalBill = billAmount + totalTip;
    const perPerson = totalBill / numberOfPeople;

    try {
      const calcService = new CalculationService();
      await calcService.create({
        restaurantId: restaurant.id!,
        billAmount,
        tipPercentage,
        numberOfPeople,
        totalTip,
        totalBill,
        perPerson,
        createdAt: new Date().toISOString(),
      });

      toast.success(`Tip for "${restaurant.name}" has been saved.`);
      setIsCalculateSheetOpen(false);
      setFormData({ restaurantId: "", billAmount: "", numberOfPeople: "" });
      await loadData();
    } catch (error) {
      console.error("Failed to save tip:", error);
      toast.error("Failed to save tip. Please try again.");
    }
  };

  const openViewSheet = (tip: TipCalculation) => {
    setSelectedTip(tip);
    setIsEditMode(false);
    setIsViewSheetOpen(true);
  };

  const openEditSheet = (tip: TipCalculation) => {
    setSelectedTip(tip);
    setIsEditMode(true);
    setIsViewSheetOpen(true);
  };

  // Update tip
  const handleUpdateTip = async () => {
    if (!selectedTip?.id) return;

    if (selectedTip.billAmount <= 0) {
      toast.warning("Bill amount must be greater than 0");
      return;
    }
    if (selectedTip.numberOfPeople < 1) {
      toast.warning("Number of people must be at least 1");
      return;
    }

    const totalTip = selectedTip.billAmount * (selectedTip.tipPercentage / 100);
    const totalBill = selectedTip.billAmount + totalTip;
    const perPerson = totalBill / selectedTip.numberOfPeople;

    try {
      const calcService = new CalculationService();
      await calcService.update(selectedTip.id, {
        billAmount: selectedTip.billAmount,
        tipPercentage: selectedTip.tipPercentage,
        numberOfPeople: selectedTip.numberOfPeople,
        totalTip,
        totalBill,
        perPerson,
      });

      setIsEditMode(false);
      await loadData();
      toast.success("Tip has been updated.");
    } catch (error) {
      console.error("Failed to update tip:", error);
      toast.error("Failed to update tip. Please try again.");
    }
  };

  // Delete tip
  const handleDelete = async (id: number) => {
    if (
      !confirm(
        "Are you sure you want to delete this tip? This cannot be undone.",
      )
    )
      return;

    try {
      const calcService = new CalculationService();
      await calcService.delete(id);
      setIsViewSheetOpen(false);
      setSelectedTip(null);
      await loadData();
      toast.success("Tip has been removed.");
    } catch (error) {
      console.error("Failed to delete tip:", error);
      toast.error("Failed to delete tip. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tips</h2>
          <p className="text-muted-foreground">
            View all tip calculations and history.
          </p>
        </div>
        <Button
          onClick={() => {
            setFormData({
              restaurantId: "",
              billAmount: "",
              numberOfPeople: "",
            });
            setIsCalculateSheetOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Calculate Tip
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="Total Tips"
          value={loading ? undefined : stats.totalTips.toFixed(2)}
          description="Sum of all tips"
          loading={loading}
        />
        <StatCard
          title="Avg Tip Amount"
          value={loading ? undefined : stats.avgTip.toFixed(2)}
          description="Average per visit"
          loading={loading}
        />
        <StatCard
          title="Total Visits"
          value={loading ? undefined : stats.totalVisits}
          description="Recorded calculations"
          loading={loading}
        />
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">Filter by restaurant:</p>
        <Select
          value={
            selectedRestaurantFilter ? String(selectedRestaurantFilter) : "all"
          }
          onValueChange={(val) =>
            setSelectedRestaurantFilter(val === "all" ? null : Number(val))
          }
        >
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="All Restaurants" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Restaurants</SelectItem>
            {restaurants.map((r) => (
              <SelectItem key={r.id} value={String(r.id)}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedRestaurantFilter && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedRestaurantFilter(null)}
          >
            <X className="mr-2 h-4 w-4" />
            Clear Filter
          </Button>
        )}
      </div>

      {/* Tips Table */}
      <div className="rounded-lg border bg-card">
        <div className="">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Restaurant</TableHead>
                <TableHead>Bill</TableHead>
                <TableHead>Tip %</TableHead>
                <TableHead>Total Tip</TableHead>
                <TableHead>Per Person</TableHead>
                <TableHead>People</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ) : filteredTips.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No tips yet. Calculate your first one!
                  </TableCell>
                </TableRow>
              ) : (
                filteredTips.map((tip) => {
                  const restaurant = restaurants.find(
                    (r) => r.id === tip.restaurantId,
                  );
                  return (
                    <TableRow key={tip.id}>
                      <TableCell>
                        {new Date(tip.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium">
                        {restaurant?.name ?? "Unknown"}
                      </TableCell>
                      <TableCell>
                        {restaurant?.currency}
                        {tip.billAmount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{tip.tipPercentage}%</Badge>
                      </TableCell>
                      <TableCell>
                        {restaurant?.currency}
                        {tip.totalTip.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {restaurant?.currency}
                        {tip.perPerson.toFixed(2)}
                      </TableCell>
                      <TableCell>{tip.numberOfPeople}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openViewSheet(tip)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditSheet(tip)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => tip.id && handleDelete(tip.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Calculate Tip Sheet */}
      <Sheet open={isCalculateSheetOpen} onOpenChange={setIsCalculateSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-1 pb-4 border-b">
            <SheetTitle className="text-2xl font-semibold">
              Calculate Tip
            </SheetTitle>
            <SheetDescription>
              Select a restaurant and enter the bill details to calculate the
              tip.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCalculateTip} className="space-y-6 py-6 px-4">
            <div className="space-y-2">
              <Label htmlFor="calc-restaurant" className="text-sm font-medium">
                Restaurant
              </Label>
              <Select
                value={formData.restaurantId}
                onValueChange={(val) =>
                  setFormData({ ...formData, restaurantId: val })
                }
              >
                <SelectTrigger id="calc-restaurant" className="h-10">
                  <SelectValue placeholder="Select a restaurant" />
                </SelectTrigger>
                <SelectContent>
                  {restaurants.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="calc-bill" className="text-sm font-medium">
                Bill Amount
              </Label>
              <div className="relative">
                <Input
                  id="calc-bill"
                  type="text"
                  inputMode="decimal"
                  value={formData.billAmount}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^\d*\.?\d*$/.test(val)) {
                      setFormData({ ...formData, billAmount: val });
                    }
                  }}
                  placeholder="0.00"
                  className="h-10 pl-7"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  {selectedRestaurantForCalc?.currency ?? "$"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="calc-tip-percent" className="text-sm font-medium">
                Tip Percentage
              </Label>
              <div className="relative">
                <Input
                  id="calc-tip-percent"
                  value={selectedRestaurantForCalc?.tipPercentage ?? ""}
                  disabled
                  placeholder="Select a restaurant first"
                  className="bg-muted/50 pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  %
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="calc-people" className="text-sm font-medium">
                Number of People
              </Label>
              <Input
                id="calc-people"
                type="text"
                inputMode="numeric"
                value={formData.numberOfPeople}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d*$/.test(val)) {
                    setFormData({ ...formData, numberOfPeople: val });
                  }
                }}
                placeholder="1"
                className="h-10"
              />
            </div>

            <Button type="submit" className="w-full">
              Calculate & Save
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      {/* View/Edit Tip Sheet */}
      <Sheet open={isViewSheetOpen} onOpenChange={setIsViewSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-1 pb-4 border-b">
            <SheetTitle className="text-2xl font-semibold flex items-center gap-2">
              <span>{isEditMode ? "Edit" : "View"} Tip</span>
              {selectedTip && (
                <Badge variant="outline" className="text-xs font-normal">
                  ID: {selectedTip.id}
                </Badge>
              )}
            </SheetTitle>
            <SheetDescription>
              {isEditMode
                ? "Update the tip calculation details below."
                : "View the tip calculation details."}
            </SheetDescription>
          </SheetHeader>

          {selectedTip && (
            <div className="space-y-6 py-6 px-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Restaurant</Label>
                <Input
                  value={
                    restaurants.find((r) => r.id === selectedTip.restaurantId)
                      ?.name ?? "Unknown"
                  }
                  disabled
                  className="bg-muted/50"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-bill" className="text-sm font-medium">
                    Bill Amount
                  </Label>
                  <Input
                    id="edit-bill"
                    type="text"
                    inputMode="decimal"
                    value={selectedTip.billAmount}
                    disabled={!isEditMode}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^\d*\.?\d*$/.test(val)) {
                        setSelectedTip({
                          ...selectedTip,
                          billAmount: val === "" ? 0 : Number(val),
                        });
                      }
                    }}
                    className={!isEditMode ? "bg-muted/50" : "h-10"}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Tip Percentage</Label>
                  <div className="relative">
                    <Input
                      value={selectedTip.tipPercentage}
                      disabled
                      className="bg-muted/50 pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      %
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-people" className="text-sm font-medium">
                  Number of People
                </Label>
                <Input
                  id="edit-people"
                  type="text"
                  inputMode="numeric"
                  value={selectedTip.numberOfPeople}
                  disabled={!isEditMode}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^\d*$/.test(val)) {
                      setSelectedTip({
                        ...selectedTip,
                        numberOfPeople: val === "" ? 0 : Number(val),
                      });
                    }
                  }}
                  className={!isEditMode ? "bg-muted/50" : "h-10"}
                />
              </div>

              <div className="rounded-lg bg-muted/50 p-4 space-y-1">
                <p className="text-xs text-muted-foreground">
                  Total Tip:{" "}
                  <span className="font-mono">
                    {selectedTip.totalTip.toFixed(2)}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Per Person:{" "}
                  <span className="font-mono">
                    {selectedTip.perPerson.toFixed(2)}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Created:{" "}
                  <span className="font-mono">
                    {new Date(selectedTip.createdAt).toLocaleString()}
                  </span>
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                {isEditMode ? (
                  <>
                    <Button className="flex-1" onClick={handleUpdateTip}>
                      Save Changes
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setIsEditMode(false);
                        const original = tips.find(
                          (t) => t.id === selectedTip.id,
                        );
                        if (original) setSelectedTip(original);
                      }}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      className="flex-1"
                      onClick={() => setIsEditMode(true)}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={() =>
                        selectedTip.id && handleDelete(selectedTip.id)
                      }
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Stat Card Component
interface StatCardProps {
  title: string;
  value?: string | number;
  description: string;
  loading: boolean;
}

function StatCard({ title, value, description, loading }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold">{value ?? 0}</div>
        )}
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}
