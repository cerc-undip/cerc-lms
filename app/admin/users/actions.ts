"use server";

import { z } from "zod";
import prisma from "@/lib/db";
import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import type { AuthUser } from "@/lib/access-control";
import { ROLE_LEVELS } from "@/lib/constants";
import type { Prisma } from "@/lib/generated/prisma/client";
import { Division, Role, UserStatus } from "@/lib/generated/prisma/enums";

import { requireSession } from "@/app/data/auth/require-session";

const updateUserStatusSchema = z.object({
  userId: z.string().min(1),
  newStatus: z.nativeEnum(UserStatus),
});

const updateUserRoleSchema = z.object({
  userId: z.string().min(1),
  newRole: z.nativeEnum(Role),
});

const deleteUserSchema = z.object({
  userId: z.string().min(1),
});

const MENTOR_MANAGEABLE_ROLES: Role[] = Object.values(Role).filter(
  (role) => ROLE_LEVELS[role] < ROLE_LEVELS.MENTOR,
);

export async function updateUserStatus(userId: string, newStatus: UserStatus) {
  const session = await requireSession({ minRole: "MENTOR" });
  const currentUser = session.user;

  try {
    const parsed = updateUserStatusSchema.safeParse({ userId, newStatus });
    if (!parsed.success) {
      return { error: "Invalid input" };
    }

    const { userId: targetUserId, newStatus: validatedStatus } = parsed.data;

    if (currentUser.id === targetUserId) {
      return { error: "You cannot change your own status here." };
    }

    const whereClause: Prisma.UserWhereInput = { id: targetUserId };

    if (currentUser.role !== "ADMIN") {
      const parsedDivision = z.nativeEnum(Division).safeParse(currentUser.division);
      if (!parsedDivision.success) {
        return { error: "Unauthorized: No division assigned" };
      }

      whereClause.division = parsedDivision.data;
      whereClause.role = { in: MENTOR_MANAGEABLE_ROLES };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: whereClause,
        data: { status: validatedStatus },
      });

      if (result.count !== 1) {
        return false;
      }

      const updatedUser = await tx.user.findUnique({
        where: { id: targetUserId },
        select: { name: true },
      });

      await tx.adminLog.create({
        data: {
          action: "UPDATE_STATUS",
          entity: "User",
          details: `Changed status of ${updatedUser?.name || targetUserId} to ${validatedStatus}`,
          userId: currentUser.id,
        },
      });

      return true;
    });

    if (!updated) {
      return { error: "Unable to update user status" };
    }

    revalidatePath("/admin/users");
    revalidateTag(CACHE_TAGS.ADMIN_STATS, "max");
    return { success: true, message: `Status updated to ${validatedStatus}` };
  } catch {
    return { error: "Failed to update status" };
  }
}

export async function updateUserRole(userId: string, newRole: Role) {
  const session = await requireSession({ minRole: "MENTOR" });
  const currentUser = session.user as AuthUser;

  try {
    const parsed = updateUserRoleSchema.safeParse({ userId, newRole });
    if (!parsed.success) {
      return { error: "Invalid input" };
    }

    ({ userId, newRole } = parsed.data);

    // Prevent self-demotion to avoid account lockout
    if (session.user.id === userId) {
      return { error: "You cannot change your own role here." };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, role: true, division: true },
    });

    if (!targetUser) return { error: "User not found" };

    if (currentUser.role !== "ADMIN") {
      if (!currentUser.division) {
        return { error: "Unauthorized: No division assigned" };
      }
      if (targetUser.division !== currentUser.division) {
        return { error: "Unauthorized: Different division" };
      }
      if (ROLE_LEVELS[targetUser.role] >= ROLE_LEVELS.MENTOR) {
        return { error: "Unauthorized: Cannot modify mentor or admin roles" };
      }
      if (newRole !== "USER" && newRole !== "MEMBER") {
        return {
          error: "Unauthorized: Mentors can only assign USER or MEMBER roles",
        };
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
    });

    await prisma.adminLog.create({
      data: {
        action: "UPDATE_ROLE",
        entity: "User",
        details: `Changed role of ${targetUser.name || userId} to ${newRole}`,
        userId: session.user.id,
      },
    });

    revalidatePath("/admin/users");
    return { success: true, message: `Role updated to ${newRole}` };
  } catch {
    return { error: "Failed to update role" };
  }
}

export async function deleteUser(userId: string) {
  const session = await requireSession({ minRole: "ADMIN" });
  const currentUser = session.user;

  try {
    const parsed = deleteUserSchema.safeParse({ userId });
    if (!parsed.success) {
      return { error: "Invalid input" };
    }

    const targetUserId = parsed.data.userId;

    if (currentUser.id === targetUserId) {
      return { error: "You cannot delete your own account." };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { division: true, status: true, name: true },
    });

    if (!targetUser) return { error: "User not found" };

    // Require user to be archived before deletion to prevent accidental data loss
    if (targetUser.status !== "ARCHIVED") {
      return { error: "User must be archived before deletion" };
    }

    await prisma.user.delete({
      where: { id: targetUserId },
    });

    await prisma.adminLog.create({
      data: {
        action: "DELETE_USER",
        entity: "User",
        details: `Deleted user ${targetUser.name || targetUserId} (was ${targetUser.division || "No Division"})`,
        userId: currentUser.id,
      },
    });

    revalidatePath("/admin/users");
    revalidateTag(CACHE_TAGS.ADMIN_STATS, "max");
    revalidateTag(CACHE_TAGS.LEADERBOARD, "max");
    return { success: true, message: "User deleted permanently" };
  } catch (error) {
    console.error(error);
    return { error: "Failed to delete user" };
  }
}
