import DiningTableVisualCard from "@/domains/identity/ui/DiningTableVisualCard";
import type {StaffWaiterCoveragePanelProps, ShiftFloorLocation} from "../types/staffSheet.types";

export default function TableAssignmentCard({table,assignedTableIds,nameValue,editingMembershipId,handleToggleTable}:Pick<StaffWaiterCoveragePanelProps,"assignedTableIds"|"nameValue"|"editingMembershipId"|"handleToggleTable"> & {table:ShiftFloorLocation["tables"][number]}){                                                            const selected =
                                                                assignedTableIds.includes(
                                                                    table.tableId,
                                                                );
                                                            const ownerId =
                                                                table.assignedWaiterMembershipId;
                                                            const ownerName =
                                                                table.assignedWaiterName;
                                                            const ownedByOther =
                                                                Boolean(
                                                                    ownerId &&
                                                                        ownerId !==
                                                                            editingMembershipId &&
                                                                        !selected,
                                                                );
                                                            const ownedBySelf =
                                                                Boolean(
                                                                    ownerId &&
                                                                        editingMembershipId &&
                                                                        ownerId ===
                                                                            editingMembershipId,
                                                                );

                                                            return (
                                                                <DiningTableVisualCard

                                                                    tableId={
                                                                        table.tableId
                                                                    }
                                                                    displayName={
                                                                        table.displayName
                                                                    }
                                                                    displayNumber={
                                                                        table.displayNumber
                                                                    }
                                                                    selected={
                                                                        selected
                                                                    }
                                                                    ownedByOther={
                                                                        ownedByOther
                                                                    }
                                                                    ownedBySelf={
                                                                        ownedBySelf
                                                                    }
                                                                    ownerName={
                                                                        ownerName
                                                                    }
                                                                    currentWaiterName={
                                                                        nameValue
                                                                    }
                                                                    onToggle={() =>
                                                                        void handleToggleTable(
                                                                            table.tableId,
                                                                            ownerId,
                                                                            ownerName,
                                                                        )
                                                                    }
                                                                    labels={{
                                                                        mine:
                                                                            "Assigned to " +
                                                                            (nameValue
                                                                                ?.trim()
                                                                                .split(
                                                                                    " ",
                                                                                )[0] ||
                                                                                "Waiter"),
                                                                        free: "Available",
                                                                        assigned:
                                                                            name =>
                                                                                "Taken by " +
                                                                                name.split(
                                                                                    " ",
                                                                                )[0],
                                                                        thisWaiter:
                                                                            nameValue?.trim() ||
                                                                            "Waiter",
                                                                    }}
                                                                />
                                                            );
}
