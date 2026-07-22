import { useEffect, useState } from "react";
import { Plus, MoreHorizontal, Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RestaurantService, type Restaurant } from "@/services/restaurant.service";
import {
  CalculationService,
  type TipCalculation,
} from "@/services/calculation.service";

export function Tips() {
  const [calculations, setCalculations] = useState<TipCalculation[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTips: 0,
    avgTipPercentage: 0,
    totalBills: 0,
    totalVisits: 0,
  });

  // Dialog states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isViewSheetOpen, setIsViewSheetOpen] = useState(false);
  const [selectedCalculation, setSelectedCalculation] =
    useState<TipCalculation | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    restaurantId: "",
    billAmount: 0,
    tipPercentage: 15,
    numberOfPeople: 1,
    notes: "",
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const totalPages = Math.ceil(calculations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCalculations = calculations
    .slice()
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(startIndex, startIndex + itemsPerPage);

  const restaurantMap = new Map<number, Restaurant>(
    restaurants.filter((r) => r.id !== undefined).map((r) => [r.id as number, r]),
  );

  const getRestaurantName = (restaurantId: number) =>
    restaurantMap.get(restaurantId)?.name ?? "Unknown Restaurant";

  const getRestaurantCurrency = (restaurantId: number) =>
    restaurantMap.get(restaurantId)?.currency ?? "$";

  const loadData = async () => {
    setLoading(true);
    try {
      const restaurantService = new RestaurantService();
      const calculationService = new CalculationService();

      const [restaurantData, calculationData] = await Promise.all([
        restaurantService.findAll(),
        calculationService.findAll(),
      ]);

      setRestaurants(restaurantData);
      setCalculations(calculationData);

      // Calculate stats directly from the full set of calculations
      const totalVisits = calculationData.length;
      const totalTips = calculationData.reduce((sum, c) => sum + c.totalTip, 0);
      const totalBills = calculationData.reduce((sum, c) => sum + c.billAmount, 0);
      const avgTipPercentage =
        totalVisits > 0
          ? calculationData.reduce((sum, c) => sum + c.tipPercentage, 0) /
            totalVisits
          : 0;

      setStats({
        totalTips,
        avgTipPercentage,
        totalBills,
        totalVisits,
      });
    } catch (error) {
      console.error("Failed to load tip calculations:", error);
      toast.error("Failed to load tip calculations. Please try again.");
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

  const resetForm = () => {
    setFormData({
      restaurantId: "",
      billAmount: 0,
      tipPercentage: 15,
      numberOfPeople: 1,
      notes: "",
    });
  };

  const handleRestaurantSelect = (value: string) => {
    const restaurant = restaurantMap.get(Number(value));
    setFormData({
      ...formData,
      restaurantId: value,
      tipPercentage: restaurant ? restaurant.tipPercentage : formData.tipPercentage,
    });
  };

  // Create calculation
  const handleCreate = async () => {
    if (!formData.restaurantId) {
      toast.warning("Please select a restaurant.");
      return;
    }
    if (!formData.billAmount || formData.billAmount <= 0) {
      toast.warning("Bill amount must be greater than 0.");
      return;
    }
    if (!formData.numberOfPeople || formData.numberOfPeople < 1) {
      toast.warning("Number of people must be at least 1.");
      return;
    }

    try {
      const service = new CalculationService();

      const totalTip = formData.billAmount * (formData.tipPercentage / 100);
      const totalBill = formData.billAmount + totalTip;
      const perPerson = totalBill / formData.numberOfPeople;

      await service.create({
        restaurantId: Number(formData.restaurantId),
        billAmount: formData.billAmount,
        tipPercentage: formData.tipPercentage,
        numberOfPeople: formData.numberOfPeople,
        totalTip,
        totalBill,
        perPerson,
        notes: formData.notes || undefined,
        createdAt: new Date().toISOString(),
      });

      setIsCreateDialogOpen(false);
      resetForm();
      await loadData();
      toast.success("Tip calculation saved.");
    } catch (error) {
      console.error("Failed to create tip calculation:", error);
      toast.error("Failed to save tip calculation. Please try again.");
    }
  };

  // Delete calculation
  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this tip calculation?")) return;
    try {
      const service = new CalculationService();
      await service.delete(id);
      setIsViewSheetOpen(false);
      setSelectedCalculation(null);
      await loadData();
      toast.success("Tip calculation removed.");
    } catch (error) {
      console.error("Failed to delete tip calculation:", error);
      toast.error("Failed to delete tip calculation. Please try again.");
    }
  };

  const openViewSheet = (calculation: TipCalculation) => {
    setSelectedCalculation(calculation);
    setIsViewSheetOpen(true);
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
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
          onClick={() => setIsCreateDialogOpen(true)}
          disabled={restaurants.length === 0}
        >
          <Plus className="mr-2 h-4 w-4" />
          New Calculation
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          title="Total Tips"
          value={loading ? undefined : `$${stats.totalTips.toFixed(2)}`}
          description="Across all restaurants"
          loading={loading}
        />
        <StatCard
          title="Average Tip %"
          value={loading ? undefined : `${stats.avgTipPercentage.toFixed(1)}%`}
          description="Across all calculations"
          loading={loading}
        />
        <StatCard
          title="Total Bills"
          value={loading ? undefined : `$${stats.totalBills.toFixed(2)}`}
          description="Sum of all bill amounts"
          loading={loading}
        />
        <StatCard
          title="Total Visits"
          value={loading ? undefined : stats.totalVisits}
          description="Calculations recorded"
          loading={loading}
        />
      </div>

      {restaurants.length === 0 && !loading && (
        <div className="rounded-lg border bg-card p-6 text-center text-muted-foreground">
          Add a restaurant first before recording a tip calculation.
        </div>
      )}

      {/* Tip History Table */}
      <div className="rounded-lg border bg-card">
        <div className="">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead>Bill</TableHead>
                <TableHead>Tip %</TableHead>
                <TableHead>Tip Amount</TableHead>
                <TableHead>Total Bill</TableHead>
                <TableHead>Per Person</TableHead>
                <TableHead>Date</TableHead>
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
              ) : paginatedCalculations.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No tip calculations yet. Add your first one!
                  </TableCell>
                </TableRow>
              ) : (
                paginatedCalculations.map((calculation) => {
                  const currency = getRestaurantCurrency(calculation.restaurantId);
                  return (
                    <TableRow key={calculation.id}>
                      <TableCell className="font-medium">
                        {getRestaurantName(calculation.restaurantId)}
                      </TableCell>
                      <TableCell>
                        {currency}
                        {calculation.billAmount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {calculation.tipPercentage}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {currency}
                        {calculation.totalTip.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {currency}
                        {calculation.totalBill.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {currency}
                        {calculation.perPerson.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {new Date(calculation.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => openViewSheet(calculation)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-500"
                              onClick={() =>
                                calculation.id && handleDelete(calculation.id)
                              }
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {!loading && calculations.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t flex-wrap">
            <div className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to{" "}
              {Math.min(startIndex + itemsPerPage, calculations.length)} of{" "}
              {calculations.length} entries
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </Button>
                ),
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* New Calculation Dialog */}
      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => {
          setIsCreateDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Tip Calculation</DialogTitle>
            <DialogDescription>
              Select a restaurant and enter the bill details below.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="restaurant">Restaurant</Label>
              <Select
                value={formData.restaurantId}
                onValueChange={handleRestaurantSelect}
              >
                <SelectTrigger id="restaurant" className="w-full">
                  <SelectValue placeholder="Select a restaurant" />
                </SelectTrigger>
                <SelectContent>
                  {restaurants.map((restaurant) => (
                    <SelectItem
                      key={restaurant.id}
                      value={String(restaurant.id)}
                    >
                      {restaurant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="billAmount">Bill Amount</Label>
                <Input
                  id="billAmount"
                  type="number"
                  value={formData.billAmount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      billAmount: Number(e.target.value),
                    })
                  }
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tipPercentage">Tip Percentage</Label>
                <Input
                  id="tipPercentage"
                  type="number"
                  value={formData.tipPercentage}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tipPercentage: Number(e.target.value),
                    })
                  }
                  min={0}
                  max={100}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="numberOfPeople">Number of People</Label>
              <Input
                id="numberOfPeople"
                type="number"
                value={formData.numberOfPeople}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    numberOfPeople: Number(e.target.value),
                  })
                }
                min={1}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="e.g., Split evenly among the table"
              />
            </div>

            {formData.billAmount > 0 && formData.numberOfPeople > 0 && (
              <div className="rounded-lg bg-muted/50 p-4 space-y-1 text-sm">
                <p>
                  Tip Amount:{" "}
                  <span className="font-medium">
                    $
                    {(
                      formData.billAmount *
                      (formData.tipPercentage / 100)
                    ).toFixed(2)}
                  </span>
                </p>
                <p>
                  Total Bill:{" "}
                  <span className="font-medium">
                    $
                    {(
                      formData.billAmount +
                      formData.billAmount * (formData.tipPercentage / 100)
                    ).toFixed(2)}
                  </span>
                </p>
                <p>
                  Per Person:{" "}
                  <span className="font-medium">
                    $
                    {(
                      (formData.billAmount +
                        formData.billAmount * (formData.tipPercentage / 100)) /
                      formData.numberOfPeople
                    ).toFixed(2)}
                  </span>
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate}>Save Calculation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Calculation Sheet */}
      <Sheet open={isViewSheetOpen} onOpenChange={setIsViewSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-1 pb-4 border-b">
            <SheetTitle className="text-2xl font-semibold flex items-center gap-2">
              <span>Tip Calculation</span>
              {selectedCalculation && (
                <Badge variant="outline" className="text-xs font-normal">
                  ID: {selectedCalculation.id}
                </Badge>
              )}
            </SheetTitle>
            <SheetDescription>
              Details for this tip calculation.
            </SheetDescription>
          </SheetHeader>

          {selectedCalculation && (
            <div className="space-y-6 py-6 px-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Restaurant</Label>
                <Input
                  value={getRestaurantName(selectedCalculation.restaurantId)}
                  disabled
                  className="bg-muted/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Bill Amount</Label>
                  <Input
                    value={`${getRestaurantCurrency(
                      selectedCalculation.restaurantId,
                    )}${selectedCalculation.billAmount.toFixed(2)}`}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Tip Percentage</Label>
                  <Input
                    value={`${selectedCalculation.tipPercentage}%`}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Tip Amount</Label>
                  <Input
                    value={`${getRestaurantCurrency(
                      selectedCalculation.restaurantId,
                    )}${selectedCalculation.totalTip.toFixed(2)}`}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Total Bill</Label>
                  <Input
                    value={`${getRestaurantCurrency(
                      selectedCalculation.restaurantId,
                    )}${selectedCalculation.totalBill.toFixed(2)}`}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Number of People
                  </Label>
                  <Input
                    value={selectedCalculation.numberOfPeople}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Per Person</Label>
                  <Input
                    value={`${getRestaurantCurrency(
                      selectedCalculation.restaurantId,
                    )}${selectedCalculation.perPerson.toFixed(2)}`}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
              </div>

              {selectedCalculation.notes && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Notes</Label>
                  <Input
                    value={selectedCalculation.notes}
                    disabled
                    className="bg-muted/50"
                  />
                </div>
              )}

              <div className="rounded-lg bg-muted/50 p-4 space-y-1">
                <p className="text-xs text-muted-foreground">
                  Recorded:{" "}
                  <span className="font-mono">
                    {new Date(selectedCalculation.createdAt).toLocaleString()}
                  </span>
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() =>
                    selectedCalculation.id &&
                    handleDelete(selectedCalculation.id)
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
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