import type {
  Employee,
  PermissionKey,
  PermissionsConfig,
  RoleGroup,
} from '../types/invoice';

export function isRoleLocked(
  config: PermissionsConfig,
  roleGroup: RoleGroup,
): boolean {
  if (roleGroup === 'owner') {
    return config.owner.locked;
  }
  return config[roleGroup]?.locked ?? false;
}

export function canPerform(
  config: PermissionsConfig,
  employee: Employee | undefined,
  permission: PermissionKey,
): boolean {
  if (!employee) return true;
  if (!employee.active) return false;

  const groupConfig = config[employee.roleGroup];
  if (!groupConfig) return false;

  // Owner always retains access to settings so they can unlock or adjust roles
  if (employee.roleGroup === 'owner' && permission === 'manageSettings') {
    return true;
  }

  if (groupConfig.locked) return false;
  return Boolean(groupConfig.permissions[permission]);
}
