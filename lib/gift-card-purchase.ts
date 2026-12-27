/** Gift value and printing charge are separate: printing does not add card balance. */
export function giftCardPurchasePrice(amount:number,format:unknown):number {
 if(!Number.isSafeInteger(amount)||amount<5000||amount>50000)throw Error('INVALID_GIFT_CARD');
 if(format!==undefined&&format!=='DIGITAL'&&format!=='PHYSICAL')throw Error('INVALID_GIFT_CARD');
 return amount+(format==='PHYSICAL'?1000:0);
}
