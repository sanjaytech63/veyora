"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, LogOut, Settings, Shield, ChevronsUpDown } from "lucide-react";
import { useAdminAuthStore } from "@/stores/admin-auth-store";
import { adminAuthApi } from "@/lib/api/admin-auth-api";
import { notifyApiError, notifyApiSuccess } from "@/lib/notifications";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  variant?: "header" | "sidebar";
  collapsed?: boolean;
}

export function UserMenu({ variant = "header", collapsed = false }: UserMenuProps) {
  const router = useRouter();
  const { admin, clearAdminAuth } = useAdminAuthStore();

  const handleLogout = async () => {
    try {
      const result = await adminAuthApi.logout();
      notifyApiSuccess(result);
    } catch (error) {
      notifyApiError(error);
    } finally {
      clearAdminAuth();
      router.push("/login");
    }
  };

  const displayName = admin
    ? `${admin.firstName} ${admin.lastName}`.trim() || admin.email
    : "Admin Operator";
  const displayEmail = admin?.email || "operator@veyora.local";
  const initials = admin?.firstName
    ? `${admin.firstName[0]}${admin.lastName ? admin.lastName[0] : ""}`.toUpperCase()
    : "AD";

  const avatarNode = admin?.avatar?.secureUrl ? (
    <Image
      src={admin.avatar.secureUrl}
      alt={displayName}
      width={28}
      height={28}
      unoptimized
      className="h-7 w-7 shrink-0 rounded-full object-cover"
    />
  ) : (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-primary">
      {initials}
    </div>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "sidebar" ? (
          <Button
            variant="ghost"
            className={cn(
              "w-full h-auto py-2 px-2 justify-start gap-2.5 rounded-xl hover:bg-accent/60",
              collapsed && "justify-center px-0"
            )}
            aria-label="Admin user menu"
          >
            <div className="rounded-full ring-1 ring-border overflow-hidden shrink-0">
              {avatarNode}
            </div>
            {!collapsed && (
              <>
                <div className="flex flex-col items-start text-left min-w-0 flex-1">
                  <span className="text-xs font-semibold text-foreground truncate w-full">
                    {displayName}
                  </span>
                  <span className="text-[11px] text-muted-foreground truncate w-full">
                    {displayEmail}
                  </span>
                </div>
                <ChevronsUpDown className="h-4 w-4 text-muted-foreground shrink-0" />
              </>
            )}
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full ring-1 ring-border overflow-hidden p-0 h-8 w-8"
          >
            {avatarNode}
            <span className="sr-only">Toggle user menu</span>
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={variant === "sidebar" ? "top" : "bottom"}
        align={variant === "sidebar" ? "start" : "end"}
        className="w-60"
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium leading-none truncate">{displayName}</p>
              {admin && (
                <Badge variant="outline" className="text-[10px] uppercase font-semibold shrink-0">
                  {admin.role}
                </Badge>
              )}
            </div>
            <p className="text-xs leading-none text-muted-foreground truncate">{displayEmail}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="gap-2 cursor-pointer">
          <Link href="/profile">
            <User className="h-4 w-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="gap-2 cursor-pointer">
          <Link href="/roles">
            <Shield className="h-4 w-4" />
            <span>Permissions &amp; RBAC</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="gap-2 cursor-pointer">
          <Link href="/settings">
            <Settings className="h-4 w-4" />
            <span>System Settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2 text-destructive focus:text-destructive cursor-pointer"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
