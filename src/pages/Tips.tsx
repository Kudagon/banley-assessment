import { Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  CalculationService,
  type TipCalculation,
} from "@/services/calculation.service";

import {
  RestaurantService,
  type Restaurant,
} from "@/services/restaurant.service";


export function Tips() {
  // State
  const [tips, setTips] = useState<TipCalculation[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    restaurantId: 0,
    billAmount: 0,
    numberOfPeople: 1,
    notes: "",
   });
  // Load data
  const loadData = async () => {
    setLoading(true);

    try {
      const calculationService = new CalculationService();
      const restaurantService = new RestaurantService();

      const calculations = await calculationService.findAll();
      const restaurantData = await restaurantService.findAll();

      setTips(calculations);
      setRestaurants(restaurantData);
    } catch (error) {
      console.error("Failed to load tip calculations:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load data when page opens
  useEffect(() => {
    void loadData();
  }, []);

  // Convert restaurantId into restaurant name
  const getRestaurantName = (restaurantId: number) => {
    const restaurant = restaurants.find((r) => r.id === restaurantId);

    return restaurant ? restaurant.name : "Unknown";
  };
  // Save function
   const handleCreate = async () => {
   if (formData.restaurantId === 0) {
     alert("Please select a restaurant.");
     return;
   }

   if (formData.billAmount <= 0) {
     alert("Please enter a valid bill amount.");
     return;
   }

   if (formData.numberOfPeople <= 0) {
     alert("Number of people must be at least 1.");
     return;
   }

   try {
     const restaurant = restaurants.find(
       (r) => r.id === formData.restaurantId,
     );

     if (!restaurant) return;

     const tipPercentage = restaurant.tipPercentage;

     const totalTip =
       (formData.billAmount * tipPercentage) / 100;

     const totalBill =
       formData.billAmount + totalTip;

     const perPerson =
       totalBill / formData.numberOfPeople;

     const service = new CalculationService();

     await service.create({
       restaurantId: formData.restaurantId,
       billAmount: formData.billAmount,
       tipPercentage,
       numberOfPeople: formData.numberOfPeople,
       totalTip,
       totalBill,
       perPerson,
       notes: formData.notes,
       createdAt: new Date().toISOString(),
     });

     setIsCreateDialogOpen(false);

     setFormData({
       restaurantId: 0,
       billAmount: 0,
       numberOfPeople: 1,
       notes: "",
     });

     await loadData();
   } catch (error) {
     console.error(error);
     alert("Failed to save calculation.");
   }
 };
 const handleDelete = async (id: number) => {
  if (!confirm("Delete this calculation?")) return;

  try {
    const service = new CalculationService();
    await service.delete(id);
    await loadData();
  } catch (error) {
    console.error(error);
    alert("Failed to delete.");
  }
};
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
               Tips
          </h2>

          <p className="text-muted-foreground">
              View all tip calculations and history.
          </p>
        </div>

  <Button onClick={() => setIsCreateDialogOpen(true)}>
    <Plus className="mr-2 h-4 w-4" />
    Add Tip
  </Button>
</div>
      {/* Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Restaurant</TableHead>
              <TableHead>Bill</TableHead>
              <TableHead>Tip %</TableHead>
              <TableHead>Total Tip</TableHead>
              <TableHead>Total Bill</TableHead>
              <TableHead>Per Person</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8"
                >
                  <Skeleton className="h-8 w-full" />
                </TableCell>
              </TableRow>
            ) : tips.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-muted-foreground"
                >
                  No tip calculations found.
                </TableCell>
              </TableRow>
            ) : (
              tips.map((tip) => (
                <TableRow key={tip.id}>
                  <TableCell>
                    {getRestaurantName(tip.restaurantId)}
                  </TableCell>

                  <TableCell>
                    {tip.billAmount}
                  </TableCell>

                  <TableCell>
                    {tip.tipPercentage}%
                  </TableCell>

                  <TableCell>
                    {tip.totalTip}
                  </TableCell>

                  <TableCell>
                    {tip.totalBill}
                  </TableCell>

                  <TableCell>
                    {tip.perPerson}
                  </TableCell>
                  <TableCell>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => tip.id && handleDelete(tip.id)}
                        >
                           <Trash2 className="h-4 w-4" />
                        </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      >
       <DialogContent>
         <DialogHeader>
            <DialogTitle>Add Tip Calculation</DialogTitle>

            <DialogDescription>
              Create a new tip calculation.
            </DialogDescription>
            <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>

                <Button onClick={handleCreate}>
                 Save
                </Button>
            </DialogFooter>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <div className="space-y-4">
          <div>
            <Label>Restaurant</Label>

              <Select
                onValueChange={(value) =>
                  setFormData({
                  ...formData,
                  restaurantId: Number(value),
                })
              }
            >
              <SelectTrigger>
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

          <div>
            <Label>Bill Amount</Label>

            <Input
              type="number"
              value={formData.billAmount}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  billAmount: Number(e.target.value),
                })
              }
            />
          </div>

          <div>
            <Label>Number of People</Label>

            <Input
              type="number"
              min={1}
              value={formData.numberOfPeople}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  numberOfPeople: Number(e.target.value),
                })
              }
            />
          </div>

          <div>
            <Label>Notes</Label>

            <Input
              value={formData.notes}
              onChange={(e) =>
                setFormData({
                 ...formData,
                 notes: e.target.value,
                })
              }
            />
          </div>
        </div>
      </div>
  );
}