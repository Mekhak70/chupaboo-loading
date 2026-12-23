import {notFound,redirect} from "next/navigation";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function Page({params}:{params:Promise<{token:string}>}){const {token}=await params;if(!/^[0-9a-f]{64}$/.test(token))notFound();redirect(`/hy/gift-card/${token}`);}
