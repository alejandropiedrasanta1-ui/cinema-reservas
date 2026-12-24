import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

// Fuera de Calendar: un componente definido dentro del render se vuelve a montar en cada render.
const ICONS = { left: ChevronLeft, right: ChevronRight, up: ChevronUp, down: ChevronDown }
const Chevron = ({ orientation = "left", className }) => {
  const Icon = ICONS[orientation]
  return <Icon className={cn("size-4", className)} />
}
const COMPONENTS = { Chevron }

function Calendar({ className, classNames, showOutsideDays = true, components, ...props }) {
  const nav = cn(buttonVariants({ variant: "outline" }), "size-7 bg-transparent p-0 opacity-50 hover:opacity-100")
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "relative flex flex-col gap-4 sm:flex-row",
        month: "flex flex-col gap-4",
        month_caption: "flex h-7 items-center justify-center",
        caption_label: "text-sm font-medium",
        nav: "absolute inset-x-0 top-0 z-1 flex justify-between",
        button_previous: nav,
        button_next: nav,
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-8 rounded-md text-[0.8rem] font-normal text-muted-foreground",
        week: "mt-2 flex w-full",
        day: cn("relative p-0 text-center text-sm", props.mode === "range" ? "" : "rounded-md"),
        day_button: cn(buttonVariants({ variant: "ghost" }), "size-8 p-0 font-normal"),
        range_start: "rounded-l-md bg-accent",
        range_end: "rounded-r-md bg-accent",
        range_middle: "bg-accent text-accent-foreground",
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground",
        today: "[&>button]:bg-accent [&>button]:text-accent-foreground",
        outside: "text-muted-foreground opacity-60",
        disabled: "text-muted-foreground opacity-50",
        hidden: "invisible",
        ...classNames,
      }}
      components={{ ...COMPONENTS, ...components }}
      {...props} />
  )
}

export { Calendar }
