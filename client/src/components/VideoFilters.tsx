import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface VideoFiltersProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: FilterSettings) => void;
}

export interface FilterSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
}

const DEFAULT_FILTERS: FilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
};

export default function VideoFilters({
  isOpen,
  onClose,
  onApplyFilters,
}: VideoFiltersProps) {
  const [filters, setFilters] = useState<FilterSettings>(DEFAULT_FILTERS);

  const handleFilterChange = (key: keyof FilterSettings, value: number) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center md:justify-center">
      <div className="bg-background w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Video Filters</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Filter controls */}
        <div className="space-y-6">
          {/* Brightness */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Brightness: {filters.brightness}%
            </label>
            <Slider
              value={[filters.brightness]}
              onValueChange={(value) =>
                handleFilterChange("brightness", value[0])
              }
              min={0}
              max={200}
              step={1}
              className="w-full"
            />
          </div>

          {/* Contrast */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Contrast: {filters.contrast}%
            </label>
            <Slider
              value={[filters.contrast]}
              onValueChange={(value) =>
                handleFilterChange("contrast", value[0])
              }
              min={0}
              max={200}
              step={1}
              className="w-full"
            />
          </div>

          {/* Saturation */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Saturation: {filters.saturation}%
            </label>
            <Slider
              value={[filters.saturation]}
              onValueChange={(value) =>
                handleFilterChange("saturation", value[0])
              }
              min={0}
              max={200}
              step={1}
              className="w-full"
            />
          </div>

          {/* Blur */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Blur: {filters.blur}px
            </label>
            <Slider
              value={[filters.blur]}
              onValueChange={(value) => handleFilterChange("blur", value[0])}
              min={0}
              max={20}
              step={1}
              className="w-full"
            />
          </div>
        </div>

        {/* Preset filters */}
        <div className="mt-6 pt-6 border-t border-border">
          <p className="text-sm font-medium mb-3">Quick Presets</p>
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFilters({
                  brightness: 120,
                  contrast: 110,
                  saturation: 120,
                  blur: 0,
                });
              }}
            >
              Vivid
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFilters({
                  brightness: 90,
                  contrast: 120,
                  saturation: 80,
                  blur: 0,
                });
              }}
            >
              Moody
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFilters({
                  brightness: 110,
                  contrast: 90,
                  saturation: 100,
                  blur: 2,
                });
              }}
            >
              Soft
            </Button>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 mt-6">
          <Button
            variant="outline"
            onClick={handleReset}
            className="flex-1"
          >
            Reset
          </Button>
          <Button onClick={handleApply} className="flex-1">
            Apply Filters
          </Button>
        </div>
      </div>
    </div>
  );
}
