import { LoaderCircle } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary"|"quiet"|"danger"; selected?: boolean; loading?: boolean; icon?: ReactNode };
export function Button({variant="quiet",selected,loading,icon,children,className,disabled,...props}:Props){return <button className={cn("uiButton",`uiButton-${variant}`,selected&&"isSelected",className)} aria-pressed={selected} aria-busy={loading} disabled={disabled||loading} {...props}>{loading?<LoaderCircle className="spinner"/>:icon}{children}</button>}
