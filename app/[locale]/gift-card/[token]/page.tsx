import {notFound} from "next/navigation";
import {GiftCardBalance} from "@/components/gift-card-balance";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function Page({params}:{params:Promise<{token:string}>}){const {token}=await params;if(!/^[0-9a-f]{64}$/.test(token))notFound();return <GiftCardBalance token={token}/>;}
