import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, ApiError } from "@/lib/api";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
};

/**
 * Creates a field through the backend so it lands in the same table the Field
 * Map reads. Only what the farmer types is sent; a field with no health
 * reading comes back as -1 and the map shows it as not measured.
 */
export const AddFieldDialog = ({ open, onOpenChange, onCreated }: Props) => {
  const [name, setName] = useState("");
  const [crop, setCrop] = useState("");
  const [area, setArea] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setName("");
    setCrop("");
    setArea("");
    setError("");
  };

  const submit = async () => {
    if (!name.trim()) {
      setError("Enter a name for the field");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch("/api/farm/fields", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), crop: crop.trim(), area: area.trim() }),
      });
      reset();
      onOpenChange(false);
      onCreated();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "The field could not be saved";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) reset(); onOpenChange(next); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a field</DialogTitle>
          <DialogDescription>
            Only the name is required. Crop and area can be filled in later.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="field-name">Field name</Label>
            <Input
              id="field-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="North plot"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="field-crop">Crop</Label>
            <Input
              id="field-crop"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              placeholder="Rice"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="field-area">Area</Label>
            <Input
              id="field-area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="2.5 acres"
            />
          </div>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Saving..." : "Save field"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
