import { useState } from 'react';
import { Region, regions } from '@/lib/i18n';
import { useRegion } from '@/hooks/use-region';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Globe } from 'lucide-react';

export function RegionSelector() {
  const { isRegionSelected, setRegion, region: currentRegion } = useRegion();
  const [open, setOpen] = useState(!isRegionSelected);

  const handleSelectRegion = (selectedRegion: Region) => {
    setRegion(selectedRegion);
    setOpen(false);
  };

  const regionOptions: Array<{ id: Region; info: typeof regions[Region] }> = [
    { id: 'spain', info: regions.spain },
    { id: 'mexico', info: regions.mexico },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-2xl" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center justify-center mb-4">
            <div className="p-4 rounded-full bg-gradient-to-br from-primary/10 to-secondary/10">
              <Globe className="w-12 h-12 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-center text-3xl font-black">
            Selecciona tu <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">región</span>
          </DialogTitle>
          <DialogDescription className="text-center text-lg">
            Esto nos ayudará a mostrarte precios y opciones de envío correctos
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          {regionOptions.map(({ id, info }) => (
            <Card
              key={id}
              className="cursor-pointer transition-all duration-300 hover:scale-105 border-2 border-border hover:border-primary/50 hover:shadow-xl"
              onClick={() => handleSelectRegion(id)}
            >
              <CardContent className="p-8">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <span className="text-7xl">{info.flag}</span>
                  <h3 className="text-2xl font-bold text-foreground">{info.name}</h3>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Puedes cambiar tu región en cualquier momento desde el menú
        </p>
      </DialogContent>
    </Dialog>
  );
}
