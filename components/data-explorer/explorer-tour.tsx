'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
} from '@/components/ui/popover';
import { chartColourPalettes } from '@/config/chart-config';
import { TOUR_STEPS, type TourStep } from '@/config/tour-steps';
import { adjacentStep, isSameRect, unionRects, type Rect } from '@/lib/tour';

const SPOTLIGHT_PADDING = 6;

const findTargets = (step: TourStep) => Array.from(document.querySelectorAll(step.target));
const measureTarget = (step: TourStep) => unionRects(findTargets(step).map((target) => target.getBoundingClientRect()));

/** Fires sprinkles from both bottom corners, unless the user prefers reduced motion. */
function celebrate() {
  for (const x of [0, 1]) {
    void confetti({
      particleCount: 90,
      angle: x === 0 ? 60 : 120,
      spread: 65,
      startVelocity: 60,
      origin: { x, y: 1 },
      colors: chartColourPalettes.get('Vibrant'),
      zIndex: 60, // above the tour, which is at z-50
      disableForReducedMotion: true,
    });
  }
}

/** Walks through the data explorer's controls, highlighting one at a time. Mount it to start. */
export function ExplorerTour({ onEnd }: { onEnd: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const step = TOUR_STEPS[stepIndex];
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;

  // Measured every frame, as targets move when the page scrolls, the sidebar opens or Plotly redraws.
  useEffect(() => {
    findTargets(step)[0]?.scrollIntoView({ block: 'nearest' });
    let frame = requestAnimationFrame(function track() {
      const measured = measureTarget(step);
      // Keeps the last position if Plotly removes the target for a moment.
      if (measured) setRect((previous) => (isSameRect(previous, measured) ? previous : measured));
      frame = requestAnimationFrame(track);
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const anchor = useMemo(
    () => rect && { getBoundingClientRect: () => new DOMRect(rect.x, rect.y, rect.width, rect.height) },
    [rect],
  );

  const goTo = (direction: 1 | -1) => {
    const index = adjacentStep(TOUR_STEPS, stepIndex, direction, (candidate) => measureTarget(candidate) !== null);
    if (index === null) {
      if (direction === 1) onEnd();
      return;
    }
    setStepIndex(index);
    if (index === TOUR_STEPS.length - 1) celebrate();
  };

  const goBack = () => {
    goTo(-1);
    // Back is removed on the first step, which would drop keyboard focus.
    nextButtonRef.current?.focus();
  };

  if (!rect || !anchor) return null;

  return (
    <>
      {createPortal(
        // Covers the page, so a stray click can't change the data mid-tour. Level with the page
        // header and the popover, and between them in the DOM, so it sits above one and below the other.
        <div className="fixed inset-0 z-50 overflow-hidden" aria-hidden>
          <div
            className="absolute rounded-lg shadow-[0_0_0_9999px_rgb(0_0_0/0.5)] ring-2 ring-primary transition-all duration-200 motion-reduce:transition-none"
            style={{
              left: rect.x - SPOTLIGHT_PADDING,
              top: rect.y - SPOTLIGHT_PADDING,
              width: rect.width + SPOTLIGHT_PADDING * 2,
              height: rect.height + SPOTLIGHT_PADDING * 2,
            }}
          />
        </div>,
        document.body,
      )}
      <Popover
        open
        modal="trap-focus"
        onOpenChange={(_, { reason }) => {
          // Clicking outside doesn't count, as it's easy to do by accident.
          if (reason === 'escape-key' || reason === 'close-press') onEnd();
        }}
      >
        <PopoverContent
          anchor={anchor}
          side={step.side}
          sideOffset={SPOTLIGHT_PADDING + 8}
          initialFocus={nextButtonRef}
          className="w-80"
        >
          <PopoverHeader aria-live="polite">
            <PopoverTitle className="pr-8">{step.title}</PopoverTitle>
            <PopoverDescription>{step.description}</PopoverDescription>
          </PopoverHeader>
          <div className="flex items-center gap-2">
            <span className="mr-auto text-xs text-muted-foreground tabular-nums">
              {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
            {!isLastStep && (
              <Button variant="ghost" size="sm" onClick={onEnd}>
                Skip
              </Button>
            )}
            {stepIndex > 0 && (
              <Button variant="outline" size="sm" onClick={goBack}>
                Back
              </Button>
            )}
            <Button ref={nextButtonRef} size="sm" onClick={() => goTo(1)}>
              {isLastStep ? 'Done' : 'Next'}
            </Button>
          </div>
          <PopoverClose
            render={<Button variant="ghost" size="icon-xs" className="absolute top-3 right-3" aria-label="Close tour" />}
          >
            <X />
          </PopoverClose>
        </PopoverContent>
      </Popover>
    </>
  );
}
