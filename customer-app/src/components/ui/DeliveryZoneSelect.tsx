import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Clock, MapPin, Wallet, Banknote } from 'lucide-react';
import clsx from 'clsx';
import type { DeliveryZone } from '../../lib/types';
import { mapDeliveryZoneOptions } from '../../lib/delivery-zone';
import { usePreferences } from '../../context/preferences';

interface DeliveryZoneSelectProps {
  zones: DeliveryZone[];
  value: number | '';
  onChange: (zoneId: number) => void;
  disabled?: boolean;
  invalid?: boolean;
  labelledBy?: string;
  describedBy?: string;
}

function ZoneOptionContent({ feeText, estimatedTimeText, minimumOrderText }: {
  feeText: string;
  estimatedTimeText: string | null;
  minimumOrderText: string | null;
}): JSX.Element {
  const { t } = usePreferences();

  return (
    <div className="min-w-0 flex-1 space-y-1">
      <p className="flex items-center gap-1.5 text-sm text-ink-600">
        <Wallet size={14} className="shrink-0" />
        <span className="break-words text-brand-500">{t('deliveryFee')}: {feeText}</span>
      </p>
      {estimatedTimeText ? (
        <p className="flex items-center gap-1.5 text-sm text-ink-600">
          <Clock size={14} className="shrink-0" />
          <span className="break-words text-brand-500">{t('estimatedDeliveryTime')}: {estimatedTimeText}</span>
        </p>
      ) : null}
      {minimumOrderText ? (
        <p className="flex items-center gap-1.5 text-sm text-ink-600">
          <Banknote size={14} className="shrink-0" />
          <span className="break-words text-brand-500">{t('minimumOrder')}: {minimumOrderText}</span>
        </p>
      ) : null}
    </div>
  );
}

export function DeliveryZoneSelect({
  zones,
  value,
  onChange,
  disabled = false,
  invalid = false,
  labelledBy,
  describedBy,
}: DeliveryZoneSelectProps): JSX.Element {
  const { t, locale } = usePreferences();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const listboxId = useId();

  const options = useMemo(() => mapDeliveryZoneOptions(zones, locale), [zones, locale]);
  const selectedIndex = zones.findIndex((zone) => zone.id === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const isEmpty = zones.length === 0;
  const isDisabled = disabled || isEmpty;

  useEffect(() => {
    if (! open) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && ! rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (! open || activeIndex < 0) {
      return;
    }

    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const openListbox = () => {
    if (isDisabled) {
      return;
    }
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const selectIndex = (index: number) => {
    const zone = zones[index];
    if (zone) {
      onChange(zone.id);
      setOpen(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (! open) {
          openListbox();
          return;
        }
        setActiveIndex((current) => (current + 1) % zones.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (! open) {
          openListbox();
          return;
        }
        setActiveIndex((current) => (current - 1 + zones.length) % zones.length);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(zones.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open && activeIndex >= 0) {
          selectIndex(activeIndex);
        } else {
          openListbox();
        }
        break;
      case 'Escape':
        event.preventDefault();
        setOpen(false);
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        break;
    }
  };

  const triggerText = selectedOption?.name ?? (isEmpty ? t('noDeliveryZonesAvailable') : t('selectDeliveryZone'));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-option-${zones[activeIndex]?.id}` : undefined}
        aria-invalid={invalid}
        disabled={isDisabled}
        onClick={openListbox}
        onKeyDown={handleKeyDown}
        className={clsx(
          'flex w-full items-center justify-between gap-3 rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 text-start text-sm text-ink-950 shadow-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60',
          invalid && 'border-rose-400 ring-2 ring-rose-100',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <MapPin size={18} className="shrink-0 text-ink-400" />
          <span className={clsx('truncate font-medium', !selectedOption && 'text-ink-400')}>{triggerText}</span>
        </span>
        <ChevronDown size={18} className={clsx('shrink-0 text-ink-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={t('deliveryZone')}
          className="dropdown-in absolute start-0 end-0 z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-ink-200 bg-ink-50 py-1 shadow-lg shadow-black/20"
        >
          {zones.map((zone, index) => {
            const option = options[index];
            const isSelected = zone.id === value;
            const isActive = activeIndex === index;

            return (
              <div
                key={zone.id}
                id={`${listboxId}-option-${zone.id}`}
                role="option"
                aria-selected={isSelected}
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectIndex(index);
                }}
                onClick={() => selectIndex(index)}
                className={clsx(
                  'flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors',
                  isActive && ! isSelected && 'bg-ink-100/70',
                  isSelected && 'bg-ink-100',
                )}
              >
                <MapPin size={18} className={clsx('shrink-0', isSelected ? 'text-brand-500' : 'text-ink-400')} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words text-ink-950">{option.name}</p>
                  <ZoneOptionContent feeText={option.feeText} estimatedTimeText={option.estimatedTimeText} minimumOrderText={option.minimumOrderText} />
                </div>
                {isSelected ? (
                  <Check size={18} className="shrink-0 text-brand-500" />
                ) : (
                  <span className="w-4 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
