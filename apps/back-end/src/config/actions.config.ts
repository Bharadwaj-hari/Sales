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
}

export const ACTIONS: ActionItem[] = [
   { id: "Exception", name: "Exceptional Flow created" },
  { id: "APPROVAL_OF_PAYMENT 1", name: "Approval of Payment R2" },
  { id: "APPROVAL_OF_PAYMENT 2", name: "Approval of Payment R3" },
  {id:"Line Item",name:"Line Item Approval"},
  {id:"Price Change",name:"Price Change Approval"},
   {id:"Delivery Edit",name:"Delivery Edit Approval"},

  // Add more actions here as needed
];
