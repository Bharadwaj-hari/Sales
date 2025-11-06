export interface UserEmail {
  id: string;
  email: string;
}

export interface LevelWithUsers {
  id: string;
  name: string;
  users: UserEmail[];
}

export interface ActionItem {
  id: string;
  name: string;
  levels?: LevelWithUsers[];
  teamEmails?: {
    id: string;
    teamName: string;
    emails: string[];
  }[];
  
}

export const ACTIONS: ActionItem[] = [
  { id: "Exception", name: "Exceptional Flow" },
  { id: "Payment", name: "Payment Approval" },
  { id: "Line Item", name: "Line Item Approval" },
  { id: "Price Change", name: "Price Change Approval" },
  { id: "Delivery Edit", name: "Delivery Edit Approval" },
  { id: "Order Creation",name: "Order Creation"}
  // Add more actions here as needed
];
