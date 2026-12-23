export type GiftStatus="inactive"|"active"|"depleted"|"blocked"|"expired";
export interface GiftCard{id:string;card_number:string;public_token:string;initial_amount:number;balance:number;currency:"AMD";status:GiftStatus;created_at:string;updated_at:string;activated_at:string|null;expires_at:string|null;pin?:string}
export interface GiftTransaction{id:string;type:string;amount:number;balance_before:number;balance_after:number;order_id:string|null;description:string;created_at:string}
export interface GiftCredentials{identifier:string;pin:string}
