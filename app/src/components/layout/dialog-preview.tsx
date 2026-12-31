"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Exercises the Radix dialog in the shell preview (foundation check). */
function DialogPreview() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="plain" arrow={false}>
          Preview dialog
        </Button>
      </DialogTrigger>
      <DialogContent>
        <p className="eyebrow mb-3">
          <span className="text-lime" aria-hidden>
            ●
          </span>{" "}
          Design system
        </p>
        <DialogTitle>Dialog component</DialogTitle>
        <DialogDescription>
          Radix dialog styled to Concept H: hairline border, large radius, lime focus ring, Escape
          and overlay click to close, focus trapped while open.
        </DialogDescription>
        <div className="mt-7 flex flex-wrap gap-3">
          <DialogClose asChild>
            <Button size="sm">Got it</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="ghost" size="plain" arrow={false}>
              Cancel
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { DialogPreview };
