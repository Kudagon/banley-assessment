import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
  CalculationService,
  type TipCalculation,
} from "@/services/calculation.service";
import {
  RestaurantService,
  type Restaurant,
} from "@/services/restaurant.service";

export function Tips() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [calculations, setCalculations] = useState<TipCalculation[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [isCreateSheetOpen, setIsCreateSheetOpen] = useState(false);
  const [selectedTip, setSelectedTip] = useState<TipCalculation | null>(null);
  const [isViewMode, setIsViewMode] = useState(true);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [detailFormData, setDetailFormData] = useState({
    restaurantId: "",
    billAmount: "",
    tipPercentage: "",
    numberOfPeople: "",
  });
  const [formData, setFormData] = useState({
    restaurantId: "",
    billAmount: "",
    tipPercentage: "",
    numberOfPeople: "",
  });
  const [loading, setLoading] = useState(true);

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
    } catch (error) {
      console.error("Failed to load tips data:", error);
      toast.error("Failed to load tip history. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const tipEntries = calculations
    .map((calculation) => ({
      calculation,
      restaurant:
        restaurants.find((restaurant) => restaurant.id === calculation.restaurantId) ?? null,
    }))
    .sort(
      (a, b) =>
        new Date(b.calculation.createdAt).getTime() -
        new Date(a.calculation.createdAt).getTime(),
    );

  const filteredTipEntries = selectedRestaurantId
    ? tipEntries.filter(
        ({ restaurant }) => restaurant?.id?.toString() === selectedRestaurantId,
      )
    : tipEntries;

  const totalTips = filteredTipEntries.reduce(
    (sum, entry) => sum + entry.calculation.totalTip,
    0,
  );
  const totalVisits = filteredTipEntries.length;
  const averageTipAmount = totalVisits > 0 ? totalTips / totalVisits : 0;

  const resetForm = () => {
    setFormData({
      restaurantId: "",
      billAmount: "",
      tipPercentage: "",
      numberOfPeople: "",
    });
  };

  const handleCreateSheetOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
    }
    setIsCreateSheetOpen(open);
  };

  const resetDetailForm = () => {
    setDetailFormData({
      restaurantId: "",
      billAmount: "",
      tipPercentage: "",
      numberOfPeople: "",
    });
  };

  const handleRestaurantChange = (value: string) => {
    const selectedRestaurant = restaurants.find(
      (restaurant) => restaurant.id?.toString() === value,
    );

    setFormData((current) => ({
      ...current,
      restaurantId: value,
      tipPercentage: selectedRestaurant?.tipPercentage?.toString() ?? "",
    }));
  };

  const openDetailSheet = (tip: TipCalculation) => {
    const restaurant = restaurants.find((entry) => entry.id === tip.restaurantId);

    setSelectedTip(tip);
    setIsViewMode(true);
    setDetailFormData({
      restaurantId: restaurant?.id?.toString() ?? "",
      billAmount: tip.billAmount.toString(),
      tipPercentage: tip.tipPercentage.toString(),
      numberOfPeople: tip.numberOfPeople.toString(),
    });
    setIsDetailSheetOpen(true);
  };

  const handleDetailRestaurantChange = (value: string) => {
    const selectedRestaurant = restaurants.find(
      (restaurant) => restaurant.id?.toString() === value,
    );

    setDetailFormData((current) => ({
      ...current,
      restaurantId: value,
      tipPercentage: selectedRestaurant?.tipPercentage?.toString() ?? "",
    }));
  };

  const handleSaveTip = async () => {
    if (!selectedTip?.id) {
      toast.error("No tip calculation selected.");
      return;
    }

    const restaurantId = detailFormData.restaurantId;
    const billAmount = Number(detailFormData.billAmount);
    const tipPercentage = Number(detailFormData.tipPercentage);
    const numberOfPeople = Number(detailFormData.numberOfPeople);

    if (!restaurantId) {
      toast.warning("Please select a restaurant.");
      return;
    }

    if (!Number.isFinite(billAmount) || billAmount <= 0) {
      toast.warning("Please enter a valid bill amount.");
      return;
    }

    if (!Number.isFinite(tipPercentage) || tipPercentage <= 0) {
      toast.warning("Please enter a valid tip percentage.");
      return;
    }

    if (!Number.isFinite(numberOfPeople) || numberOfPeople <= 0) {
      toast.warning("Please enter a valid number of people.");
      return;
    }

    const selectedRestaurant = restaurants.find(
      (restaurant) => restaurant.id?.toString() === restaurantId,
    );

    if (!selectedRestaurant?.id) {
      toast.error("The selected restaurant could not be found.");
      return;
    }

    const totalTip = billAmount * (tipPercentage / 100);
    const totalBill = billAmount + totalTip;
    const perPerson = totalBill / numberOfPeople;

    try {
      const calculationService = new CalculationService();
      await calculationService.update(selectedTip.id, {
        restaurantId: selectedRestaurant.id,
        billAmount,
        tipPercentage,
        numberOfPeople,
        totalTip,
        totalBill,
        perPerson,
      });

      resetDetailForm();
      setIsDetailSheetOpen(false);
      setSelectedTip(null);
      await loadData();
      toast.success("Tip calculation updated successfully.");
    } catch (error) {
      console.error("Failed to update tip calculation:", error);
      toast.error("Failed to update tip calculation. Please try again.");
    }
  };

  const handleDeleteTip = async () => {
    if (!selectedTip?.id) {
      toast.error("No tip calculation selected.");
      return;
    }

    try {
      const calculationService = new CalculationService();
      await calculationService.delete(selectedTip.id);

      setIsDeleteDialogOpen(false);
      setSelectedTip(null);
      await loadData();
      toast.success("Tip calculation deleted successfully.");
    } catch (error) {
      console.error("Failed to delete tip calculation:", error);
      toast.error("Failed to delete tip calculation. Please try again.");
    }
  };

  const handleCalculateAndSave = async () => {
    const restaurantId = formData.restaurantId;
    const billAmount = Number(formData.billAmount);
    const tipPercentage = Number(formData.tipPercentage);
    const numberOfPeople = Number(formData.numberOfPeople);

    if (!restaurantId) {
      toast.warning("Please select a restaurant.");
      return;
    }

    if (!Number.isFinite(billAmount) || billAmount <= 0) {
      toast.warning("Please enter a valid bill amount.");
      return;
    }

    if (!Number.isFinite(tipPercentage) || tipPercentage <= 0) {
      toast.warning("Please enter a valid tip percentage.");
      return;
    }

    if (!Number.isFinite(numberOfPeople) || numberOfPeople <= 0) {
      toast.warning("Please enter a valid number of people.");
      return;
    }

    const selectedRestaurant = restaurants.find(
      (restaurant) => restaurant.id?.toString() === restaurantId,
    );

    if (!selectedRestaurant?.id) {
      toast.error("The selected restaurant could not be found.");
      return;
    }

    const totalTip = billAmount * (tipPercentage / 100);
    const totalBill = billAmount + totalTip;
    const perPerson = totalBill / numberOfPeople;

    try {
      const calculationService = new CalculationService();
      await calculationService.create({
        restaurantId: selectedRestaurant.id,
        billAmount,
        tipPercentage,
        numberOfPeople,
        totalTip,
        totalBill,
        perPerson,
        createdAt: new Date().toISOString(),
      });

      resetForm();
      setIsCreateSheetOpen(false);
      await loadData();
      toast.success("Tip calculation saved successfully.");
    } catch (error) {
      console.error("Failed to save tip calculation:", error);
      toast.error("Failed to save tip calculation. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Tips</h2>
        <p className="text-muted-foreground">
          View all tip calculations and history.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4">
        <div className="text-sm font-medium">Filter by restaurant</div>
        <Select
          value={selectedRestaurantId ?? "all"}
          onValueChange={(value) => setSelectedRestaurantId(value === "all" ? null : value)}
        >
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="All Restaurants" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Restaurants</SelectItem>
            {restaurants
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((restaurant) => (
                <SelectItem key={restaurant.id} value={restaurant.id?.toString() ?? ""}>
                  {restaurant.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {selectedRestaurantId ? (
          <Button variant="outline" size="sm" onClick={() => setSelectedRestaurantId(null)}>
            Clear Filter
          </Button>
        ) : null}

        <Sheet open={isCreateSheetOpen} onOpenChange={handleCreateSheetOpenChange}>
          <SheetTrigger asChild>
            <Button>Calculate Tip</Button>
          </SheetTrigger>
          <SheetContent side="right" className="sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Calculate Tip</SheetTitle>
              <SheetDescription>
                Create a new tip calculation for one of your restaurants.
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-4 px-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="restaurant">Restaurant</Label>
                <Select value={formData.restaurantId} onValueChange={handleRestaurantChange}>
                  <SelectTrigger id="restaurant">
                    <SelectValue placeholder="Select a restaurant" />
                  </SelectTrigger>
                  <SelectContent>
                    {restaurants
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((restaurant) => (
                        <SelectItem key={restaurant.id} value={restaurant.id?.toString() ?? ""}>
                          {restaurant.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="billAmount">Bill Amount</Label>
                <Input
                  id="billAmount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={formData.billAmount}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      billAmount: event.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tipPercentage">Tip Percentage</Label>
                <Input
                  id="tipPercentage"
                  type="number"
                  step="0.01"
                  value={formData.tipPercentage}
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="numberOfPeople">Number of People</Label>
                <Input
                  id="numberOfPeople"
                  type="number"
                  min="1"
                  step="1"
                  value={formData.numberOfPeople}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      numberOfPeople: event.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <SheetFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForm();
                  setIsCreateSheetOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleCalculateAndSave}>
                Calculate & Save
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Tips</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <div className="text-2xl font-semibold">${totalTips.toFixed(2)}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Tip Amount</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <div className="text-2xl font-semibold">
                ${averageTipAmount.toFixed(2)}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Visits</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <div className="text-2xl font-semibold">{totalVisits}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Sheet open={isDetailSheetOpen} onOpenChange={(open) => {
        setIsDetailSheetOpen(open);
        if (!open) {
          resetDetailForm();
          setSelectedTip(null);
          setIsViewMode(true);
        }
      }}>
        <SheetContent side="right" className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{isViewMode ? "Tip Details" : "Edit Tip"}</SheetTitle>
            <SheetDescription>
              {isViewMode
                ? "Review the selected tip calculation."
                : "Update the selected tip calculation details."}
            </SheetDescription>
          </SheetHeader>

          {selectedTip ? (
            <div className="space-y-4 px-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="detail-restaurant">Restaurant</Label>
                {isViewMode ? (
                  <div className="rounded-md border bg-background px-3 py-2 text-sm">
                    {restaurants.find((restaurant) => restaurant.id === selectedTip.restaurantId)?.name ?? "Unknown restaurant"}
                  </div>
                ) : (
                  <Select value={detailFormData.restaurantId} onValueChange={handleDetailRestaurantChange}>
                    <SelectTrigger id="detail-restaurant">
                      <SelectValue placeholder="Select a restaurant" />
                    </SelectTrigger>
                    <SelectContent>
                      {restaurants
                        .slice()
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((restaurant) => (
                          <SelectItem key={restaurant.id} value={restaurant.id?.toString() ?? ""}>
                            {restaurant.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="detail-billAmount">Bill Amount</Label>
                {isViewMode ? (
                  <div className="rounded-md border bg-background px-3 py-2 text-sm">
                    {selectedTip.billAmount.toFixed(2)}
                  </div>
                ) : (
                  <Input
                    id="detail-billAmount"
                    type="number"
                    step="0.01"
                    value={detailFormData.billAmount}
                    onChange={(event) =>
                      setDetailFormData((current) => ({
                        ...current,
                        billAmount: event.target.value,
                      }))
                    }
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="detail-tipPercentage">Tip Percentage</Label>
                {isViewMode ? (
                  <div className="rounded-md border bg-background px-3 py-2 text-sm">
                    {selectedTip.tipPercentage}%
                  </div>
                ) : (
                  <Input
                    id="detail-tipPercentage"
                    type="number"
                    step="0.01"
                    value={detailFormData.tipPercentage}
                    onChange={(event) =>
                      setDetailFormData((current) => ({
                        ...current,
                        tipPercentage: event.target.value,
                      }))
                    }
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="detail-numberOfPeople">Number of People</Label>
                {isViewMode ? (
                  <div className="rounded-md border bg-background px-3 py-2 text-sm">
                    {selectedTip.numberOfPeople}
                  </div>
                ) : (
                  <Input
                    id="detail-numberOfPeople"
                    type="number"
                    min="1"
                    step="1"
                    value={detailFormData.numberOfPeople}
                    onChange={(event) =>
                      setDetailFormData((current) => ({
                        ...current,
                        numberOfPeople: event.target.value,
                      }))
                    }
                  />
                )}
              </div>

              <div className="rounded-md border bg-muted/30 p-3 text-sm">
                <div>Total Tip: {selectedTip.totalTip.toFixed(2)}</div>
                <div>Total Bill: {selectedTip.totalBill.toFixed(2)}</div>
                <div>Per Person: {selectedTip.perPerson.toFixed(2)}</div>
              </div>
            </div>
          ) : null}

          <SheetFooter className="gap-2">
            {isViewMode ? (
              <Button type="button" onClick={() => setIsViewMode(false)}>
                Edit
              </Button>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setIsViewMode(true)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleSaveTip}>
                  Save
                </Button>
              </>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete tip calculation?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The selected tip calculation will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteTip}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="rounded-lg border bg-card p-0 text-muted-foreground">
        {loading ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
          </div>
        ) : filteredTipEntries.length === 0 ? (
          <div className="p-6 text-center">No tip calculations found for the selected restaurant.</div>
        ) : (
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
              {filteredTipEntries.map(({ calculation, restaurant }) => {
                const currency = restaurant?.currency ?? "$";

                return (
                  <TableRow key={calculation.id}>
                    <TableCell>
                      {new Date(calculation.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{restaurant?.name ?? "Unknown restaurant"}</TableCell>
                    <TableCell>{`${currency}${calculation.billAmount.toFixed(2)}`}</TableCell>
                    <TableCell>{`${calculation.tipPercentage}%`}</TableCell>
                    <TableCell>{`${currency}${calculation.totalTip.toFixed(2)}`}</TableCell>
                    <TableCell>{`${currency}${calculation.perPerson.toFixed(2)}`}</TableCell>
                    <TableCell>{calculation.numberOfPeople}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDetailSheet(calculation)}
                        >
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const restaurant = restaurants.find(
                              (entry) => entry.id === calculation.restaurantId,
                            );

                            setSelectedTip(calculation);
                            setIsViewMode(false);
                            setDetailFormData({
                              restaurantId: restaurant?.id?.toString() ?? "",
                              billAmount: calculation.billAmount.toString(),
                              tipPercentage: calculation.tipPercentage.toString(),
                              numberOfPeople: calculation.numberOfPeople.toString(),
                            });
                            setIsDetailSheetOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedTip(calculation);
                            setIsDeleteDialogOpen(true);
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
