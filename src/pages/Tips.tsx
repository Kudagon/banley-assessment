import { useEffect, useState } from "react";
import { Plus, MoreHorizontal, Eye, Edit, Trash2 } from "lucide-react";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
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
import { RestaurantService } from "@/services/restaurant.service";
import { CalculationService } from "@/services/calculation.service";

export function Tips() {
  const [tips, setTips] = useState<any[]>([]);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(true);

  // Sheets Control states
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isViewSheetOpen, setIsViewSheetOpen] = useState(false);
  const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
  
  const [selectedTip, setSelectedTip] = useState<any | null>(null);

  // Form states for Add
  const [formRestaurantId, setFormRestaurantId] = useState<string>("");
  const [manualRestaurantName, setManualRestaurantName] = useState<string>("");
  const [manualTipPercentage, setManualTipPercentage] = useState<string>("15");
  const [billAmount, setBillAmount] = useState<string>("");
  const [numberOfPeople, setNumberOfPeople] = useState<string>("1");

  // Form states for Edit
  const [editTipId, setEditTipId] = useState<number | null>(null);
  const [editRestaurantName, setEditRestaurantName] = useState<string>("");
  const [editBillAmount, setEditBillAmount] = useState<string>("");
  const [editTipPercentage, setEditTipPercentage] = useState<string>("15");
  const [editNumberOfPeople, setEditNumberOfPeople] = useState<string>("1");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  const loadData = async () => {
    setLoading(true);
    try {
      const calculationService = new CalculationService();
      const restaurantService = new RestaurantService();
      const allTips = await calculationService.findAll();
      const allRestaurants = await restaurantService.findAll();
      setTips(allTips);
      setRestaurants(allRestaurants || []);
    } catch (error) {
      console.error("Error loading tips:", error);
      toast.error("Failed to load tips. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  // Filtered tips
  const filteredTips =
    selectedRestaurant === "all"
      ? tips
      : tips.filter((tip) => String(tip.restaurantId) === selectedRestaurant || String(tip.restaurantName) === selectedRestaurant);

  // Pagination calculations
  const totalPages = Math.ceil(filteredTips.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTips = filteredTips.slice(startIndex, startIndex + itemsPerPage);

  const totalTips = filteredTips.reduce((sum, tip) => sum + (tip.totalTip || 0), 0);
  const totalVisits = filteredTips.length;
  const avgTipAmount = totalVisits > 0 ? totalTips / totalVisits : 0;

  // Add Form calculations
  const selectedFormRestaurant = restaurants.find(
    (r) => String(r.id) === formRestaurantId
  );
  const tipPercentage = selectedFormRestaurant 
    ? Number(selectedFormRestaurant.tipPercentage) || 0 
    : Number(manualTipPercentage) || 0;

  const billNum = parseFloat(billAmount) || 0;
  const peopleNum = parseInt(numberOfPeople) || 1;
  const calculatedTip = (billNum * tipPercentage) / 100;
  const calculatedTotal = billNum + calculatedTip;
  const perPerson = peopleNum > 0 ? calculatedTotal / peopleNum : 0;

  // Edit Form calculations
  const editBillNum = parseFloat(editBillAmount) || 0;
  const editPeopleNum = parseInt(editNumberOfPeople) || 1;
  const editTipPercentageNum = parseFloat(editTipPercentage) || 0;
  const editCalculatedTip = (editBillNum * editTipPercentageNum) / 100;
  const editCalculatedTotal = editBillNum + editCalculatedTip;
  const editPerPerson = editPeopleNum > 0 ? editCalculatedTotal / editPeopleNum : 0;

  // Save New Tip
  const handleCalculate = async () => {
    const restaurantNameFinal = selectedFormRestaurant 
      ? selectedFormRestaurant.name 
      : manualRestaurantName.trim();

    if (!restaurantNameFinal) {
      toast.warning("Please select or enter a restaurant name.");
      return;
    }
    if (billNum <= 0) {
      toast.warning("Please enter a valid bill amount.");
      return;
    }

    try {
      const calculationService = new CalculationService();
      await calculationService.create({
        restaurantId: selectedFormRestaurant ? Number(selectedFormRestaurant.id) : Date.now(),
        restaurantName: restaurantNameFinal,
        billAmount: billNum,
        tipPercentage,
        numberOfPeople: peopleNum,
        totalTip: calculatedTip,
        totalBill: calculatedTotal,
        perPerson,
        createdAt: new Date().toISOString(),
      });
      
      await loadData();
      setIsSheetOpen(false);
      setFormRestaurantId("");
      setManualRestaurantName("");
      setBillAmount("");
      setNumberOfPeople("1");
      toast.success("Tip calculation saved successfully.");
    } catch (error) {
      console.error("Failed to save tip calculation:", error);
      toast.error("Failed to save calculation. Please try again.");
    }
  };

  // Open Edit Sheet & populate data
  const handleOpenEdit = (tip: any) => {
    setEditTipId(tip.id);
    setEditRestaurantName(tip.restaurantName || getRestaurantName(tip));
    setEditBillAmount(String(tip.billAmount || ""));
    setEditTipPercentage(String(tip.tipPercentage || "15"));
    setEditNumberOfPeople(String(tip.numberOfPeople || "1"));
    setIsEditSheetOpen(true);
  };

  // Update Tip Handler
  const handleUpdate = async () => {
    if (editBillNum <= 0) {
      toast.warning("Please enter a valid bill amount.");
      return;
    }

    try {
      const calculationService = new CalculationService();
      // Assuming your service has an update method, otherwise we delete & recreate or call update
      if (typeof calculationService.update === "function") {
        await calculationService.update(editTipId, {
          restaurantName: editRestaurantName,
          billAmount: editBillNum,
          tipPercentage: editTipPercentageNum,
          numberOfPeople: editPeopleNum,
          totalTip: editCalculatedTip,
          totalBill: editCalculatedTotal,
          perPerson: editPerPerson,
        });
      } else {
        // Fallback if update isn't directly exposed: delete old and create new with same ID
        await calculationService.delete(editTipId);
        await calculationService.create({
          id: editTipId,
          restaurantName: editRestaurantName,
          billAmount: editBillNum,
          tipPercentage: editTipPercentageNum,
          numberOfPeople: editPeopleNum,
          totalTip: editCalculatedTip,
          totalBill: editCalculatedTotal,
          perPerson: editPerPerson,
          createdAt: new Date().toISOString(),
        });
      }

      await loadData();
      setIsEditSheetOpen(false);
      toast.success("Tip calculation updated successfully.");
    } catch (error) {
      console.error("Failed to update tip:", error);
      toast.error("Failed to update calculation. Please try again.");
    }
  };

  // Delete tip handler
  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this calculation?")) return;
    try {
      const calculationService = new CalculationService();
      await calculationService.delete(id);
      setIsViewSheetOpen(false);
      setSelectedTip(null);
      await loadData();
      toast.success("Tip calculation has been removed.");
    } catch (error) {
      console.error("Failed to delete tip:", error);
      toast.error("Failed to delete calculation. Please try again.");
    }
  };

  const getRestaurantName = (tip: any) => {
    if (tip.restaurantName) return tip.restaurantName;
    const restaurant = restaurants.find((r) => Number(r.id) === Number(tip.restaurantId));
    return restaurant ? restaurant.name : "Unknown Restaurant";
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
        <Button onClick={() => setIsSheetOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Calculate Tip
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Select 
            value={selectedRestaurant} 
            onValueChange={(val) => {
              setSelectedRestaurant(val);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="All Restaurants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Restaurants</SelectItem>
              {restaurants.map((r: any) => (
                <SelectItem key={r.id} value={String(r.id)}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedRestaurant !== "all" && (
            <Button variant="outline" onClick={() => setSelectedRestaurant("all")}>
              Clear Filter
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="Total Tips"
          value={loading ? undefined : `$${totalTips.toFixed(2)}`}
          description="Total tips calculated"
          loading={loading}
        />
        <StatCard
          title="Avg Tip Amount"
          value={loading ? undefined : `$${avgTipAmount.toFixed(2)}`}
          description="Average tip per visit"
          loading={loading}
        />
        <StatCard
          title="Total Visits"
          value={loading ? undefined : totalVisits}
          description="Recorded restaurant visits"
          loading={loading}
        />
      </div>

      {/* Tips Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Restaurant</TableHead>
              <TableHead>Bill Amount</TableHead>
              <TableHead>Tip %</TableHead>
              <TableHead>Total Tip</TableHead>
              <TableHead>People</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <Skeleton className="h-8 w-full" />
                </TableCell>
              </TableRow>
            ) : paginatedTips.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No tip calculations found. Click "Calculate Tip" to add one!
                </TableCell>
              </TableRow>
            ) : (
              paginatedTips.map((tip) => (
                <TableRow key={tip.id}>
                  <TableCell className="font-medium">
                    {getRestaurantName(tip)}
                  </TableCell>
                  <TableCell>${Number(tip.billAmount).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{tip.tipPercentage}%</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-green-600">
                    ${Number(tip.totalTip).toFixed(2)}
                  </TableCell>
                  <TableCell>{tip.numberOfPeople}</TableCell>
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
                          onClick={() => {
                            setSelectedTip(tip);
                            setIsViewSheetOpen(true);
                          }}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleOpenEdit(tip)}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-red-500"
                          onClick={() => tip.id && handleDelete(tip.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        {!loading && filteredTips.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t flex-wrap">
            <div className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to{" "}
              {Math.min(startIndex + itemsPerPage, filteredTips.length)} of{" "}
              {filteredTips.length} entries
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
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => goToPage(page)}
                >
                  {page}
                </Button>
              ))}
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

      {/* Calculate Tip Sheet (Add Form) */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-1 pb-4 border-b">
            <SheetTitle className="text-2xl font-semibold">Calculate Tip</SheetTitle>
            <SheetDescription>Add a new tip calculation.</SheetDescription>
          </SheetHeader>

          <div className="space-y-4 py-6 px-1">
            <div className="space-y-2">
              <Label>Restaurant</Label>
              <Select value={formRestaurantId} onValueChange={(val) => {
                setFormRestaurantId(val);
                if(val) setManualRestaurantName("");
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a restaurant" />
                </SelectTrigger>
                <SelectContent>
                  {restaurants.map((r: any) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.name} ({r.tipPercentage}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {restaurants.length === 0 || !formRestaurantId ? (
              <div className="space-y-2 p-3 bg-muted/30 rounded-lg border">
                <Label className="text-xs text-muted-foreground">Or type restaurant name manually:</Label>
                <Input
                  value={manualRestaurantName}
                  onChange={(e) => {
                    setManualRestaurantName(e.target.value);
                    if(e.target.value) setFormRestaurantId("");
                  }}
                  placeholder="e.g., Pizza Hut"
                />
              </div>
            ) : null}

            <div className="space-y-2">
              <Label>Bill Amount</Label>
              <Input
                type="number"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label>Tip Percentage</Label>
              <Input 
                type="number" 
                value={formRestaurantId ? tipPercentage : manualTipPercentage} 
                onChange={(e) => setManualTipPercentage(e.target.value)}
                readOnly={!!formRestaurantId} 
                disabled={!!formRestaurantId} 
                className="bg-muted/50" 
              />
            </div>

            <div className="space-y-2">
              <Label>Number of People</Label>
              <Input
                type="number"
                min="1"
                value={numberOfPeople}
                onChange={(e) => setNumberOfPeople(e.target.value)}
              />
            </div>

            {billNum > 0 && (
              <div className="rounded-lg bg-muted/50 p-4 space-y-2 mt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Calculated Tip:</span>
                  <span className="font-semibold">${calculatedTip.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Bill:</span>
                  <span className="font-semibold">${calculatedTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-muted-foreground">Per Person:</span>
                  <span className="font-bold text-primary">${perPerson.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <SheetFooter className="pt-4 border-t">
            <Button variant="outline" onClick={() => setIsSheetOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCalculate}>Calculate & Save</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Edit Tip Sheet (Edit Form) */}
      <Sheet open={isEditSheetOpen} onOpenChange={setIsEditSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-1 pb-4 border-b">
            <SheetTitle className="text-2xl font-semibold">Edit Tip Calculation</SheetTitle>
            <SheetDescription>Modify the saved calculation details.</SheetDescription>
          </SheetHeader>

          <div className="space-y-4 py-6 px-1">
            <div className="space-y-2">
              <Label>Restaurant Name</Label>
              <Input
                value={editRestaurantName}
                onChange={(e) => setEditRestaurantName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Bill Amount</Label>
              <Input
                type="number"
                value={editBillAmount}
                onChange={(e) => setEditBillAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Tip Percentage</Label>
              <Input
                type="number"
                value={editTipPercentage}
                onChange={(e) => setEditTipPercentage(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Number of People</Label>
              <Input
                type="number"
                min="1"
                value={editNumberOfPeople}
                onChange={(e) => setEditNumberOfPeople(e.target.value)}
              />
            </div>

            {editBillNum > 0 && (
              <div className="rounded-lg bg-muted/50 p-4 space-y-2 mt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Updated Tip:</span>
                  <span className="font-semibold">${editCalculatedTip.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Bill:</span>
                  <span className="font-semibold">${editCalculatedTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-muted-foreground">Per Person:</span>
                  <span className="font-bold text-primary">${editPerPerson.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <SheetFooter className="pt-4 border-t">
            <Button variant="outline" onClick={() => setIsEditSheetOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate}>Save Changes</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* View Tip Details Sheet */}
      <Sheet open={isViewSheetOpen} onOpenChange={setIsViewSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-1 pb-4 border-b">
            <SheetTitle className="text-2xl font-semibold">Tip Calculation Details</SheetTitle>
            <SheetDescription>Detailed breakdown of the saved calculation.</SheetDescription>
          </SheetHeader>

          {selectedTip && (
            <div className="space-y-6 py-6 px-1">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Restaurant</span>
                <p className="text-lg font-medium">{getRestaurantName(selectedTip)}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Bill Amount</span>
                  <p className="text-base font-semibold">${Number(selectedTip.billAmount).toFixed(2)}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Tip Percentage</span>
                  <p><Badge variant="outline">{selectedTip.tipPercentage}%</Badge></p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Total Tip</span>
                  <p className="text-base font-semibold text-green-600">${Number(selectedTip.totalTip).toFixed(2)}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Number of People</span>
                  <p className="text-base font-semibold">{selectedTip.numberOfPeople}</p>
                </div>
              </div>

              <div className="rounded-lg bg-muted/50 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Bill (with tip):</span>
                  <span className="font-semibold">${Number(selectedTip.totalBill).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-muted-foreground">Amount Per Person:</span>
                  <span className="font-bold text-primary">${Number(selectedTip.perPerson).toFixed(2)}</span>
                </div>
              </div>

              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground">
                  Calculated At:{" "}
                  <span className="font-mono">
                    {new Date(selectedTip.createdAt).toLocaleString()}
                  </span>
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  className="w-1/2"
                  onClick={() => {
                    setIsViewSheetOpen(false);
                    handleOpenEdit(selectedTip);
                  }}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  className="w-1/2"
                  onClick={() => selectedTip.id && handleDelete(selectedTip.id)}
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