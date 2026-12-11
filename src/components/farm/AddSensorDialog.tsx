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

type FieldOption = { id: string; name: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fields: FieldOption[];
  onCreated: () => void;
};

const SENSOR_TYPES = [
  { value: "soil_moisture", label: "Soil moisture" },
  { value: "temperature", label: "Temperature" },
  { value: "ph", label: "Soil pH" },
  { value: "npk", label: "NPK" },
];

/** Registers a sensor through the backend, optionally attached to one of the farmer's fields. */
export const AddSensorDialog = ({ open, onOpenChange, fields, onCreated }: Props) => {
  const [name, setName] = useState("");
  const [type, setType] = useState("soil_moisture");
  const [unit, setUnit] = useState("");
  const [fieldId, setFieldId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setName("");
    setType("soil_moisture");
    setUnit("");
    setFieldId("");
    setError("");
  };

  const submit = async () => {
    if (!name.trim()) {
      setError("Enter a name for the sensor");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch("/api/farm/sensors", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          type,
          unit: unit.trim(),
          fieldId: fieldId || undefined,
        }),
      });
      reset();
      onOpenChange(false);
      onCreated();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "The sensor could not be saved";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) reset(); onOpenChange(next); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a sensor</DialogTitle>
          <DialogDescription>
            Only the name is required. Attach it to a field to see it in that field's readings.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sensor-name">Sensor name</Label>
            <Input
              id="sensor-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Soil probe 1"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sensor-type">Type</Label>
            <select
              id="sensor-type"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {SENSOR_TYPES.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sensor-unit">Unit</Label>
            <Input
              id="sensor-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="%"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sensor-field">Field</Label>
            <select
              id="sensor-field"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={fieldId}
              onChange={(e) => setFieldId(e.target.value)}
            >
              <option value="">Not attached to a field</option>
              {fields.map((field) => (
                <option key={field.id} value={field.id}>{field.name}</option>
              ))}
            </select>
          </div>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Saving..." : "Save sensor"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
