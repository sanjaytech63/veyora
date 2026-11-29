"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";

type AttachmentOrientation = "horizontal" | "vertical";
type AttachmentState = "idle" | "uploading" | "error";

interface AttachmentContextValue {
  orientation: AttachmentOrientation;
  state: AttachmentState;
}

const AttachmentContext = React.createContext<AttachmentContextValue>({
  orientation: "horizontal",
  state: "idle",
});

function useAttachmentContext() {
  return React.useContext(AttachmentContext);
}

const AttachmentGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-wrap items-stretch gap-2.5", className)} {...props} />
  )
);
AttachmentGroup.displayName = "AttachmentGroup";

export interface AttachmentProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: AttachmentOrientation;
  state?: AttachmentState;
}

const Attachment = React.forwardRef<HTMLDivElement, AttachmentProps>(
  ({ className, orientation = "horizontal", state = "idle", ...props }, ref) => (
    <AttachmentContext.Provider value={{ orientation, state }}>
      <div
        ref={ref}
        data-orientation={orientation}
        data-state={state}
        className={cn(
          "group relative overflow-hidden rounded-lg border bg-card text-card-foreground transition-colors",
          orientation === "vertical" ? "flex w-32 flex-col" : "flex items-center gap-3 p-2.5",
          state === "uploading" && "border-primary/40 bg-primary/5",
          state === "error" && "border-destructive/50 bg-destructive/5",
          className
        )}
        {...props}
      />
    </AttachmentContext.Provider>
  )
);
Attachment.displayName = "Attachment";

export interface AttachmentMediaProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "icon" | "image";
}

const AttachmentMedia = React.forwardRef<HTMLDivElement, AttachmentMediaProps>(
  ({ className, variant = "icon", ...props }, ref) => {
    const { orientation } = useAttachmentContext();

    return (
      <div
        ref={ref}
        data-variant={variant}
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden bg-muted text-muted-foreground",
          orientation === "vertical"
            ? variant === "image"
              ? "aspect-square w-full border-b border-border/60 [&_img]:h-full [&_img]:w-full [&_img]:object-cover"
              : "h-24 w-full border-b border-border/60 [&_svg]:h-6 [&_svg]:w-6"
            : variant === "image"
              ? "h-10 w-10 rounded-md [&_img]:h-full [&_img]:w-full [&_img]:object-cover"
              : "h-9 w-9 rounded-md [&_svg]:h-4 [&_svg]:w-4",
          className
        )}
        {...props}
      />
    );
  }
);
AttachmentMedia.displayName = "AttachmentMedia";

const AttachmentContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { orientation } = useAttachmentContext();

    return (
      <div
        ref={ref}
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          orientation === "vertical" ? "p-2" : "gap-0.5",
          className
        )}
        {...props}
      />
    );
  }
);
AttachmentContent.displayName = "AttachmentContent";

const AttachmentTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("truncate text-xs font-medium leading-tight text-foreground", className)}
    {...props}
  />
));
AttachmentTitle.displayName = "AttachmentTitle";

const AttachmentDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("truncate text-[11px] leading-tight text-muted-foreground", className)}
    {...props}
  />
));
AttachmentDescription.displayName = "AttachmentDescription";

const AttachmentActions = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { orientation } = useAttachmentContext();

    return (
      <div
        ref={ref}
        className={cn(
          "flex shrink-0 items-center gap-1",
          orientation === "vertical" &&
            "absolute right-1.5 top-1.5 rounded-md bg-background/80 p-0.5 backdrop-blur-sm",
          className
        )}
        {...props}
      />
    );
  }
);
AttachmentActions.displayName = "AttachmentActions";

const AttachmentAction = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "ghost", size = "icon", type = "button", ...props }, ref) => (
    <Button
      ref={ref}
      type={type}
      variant={variant}
      size={size}
      className={cn("h-7 w-7 rounded-md [&_svg]:h-3.5 [&_svg]:w-3.5", className)}
      {...props}
    />
  )
);
AttachmentAction.displayName = "AttachmentAction";

export {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
};
