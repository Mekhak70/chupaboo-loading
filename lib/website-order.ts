import type { CartItem } from "@/components/cart-context";
import { checkoutUnitPrice } from "@/lib/finance";

type Delivery = { email?:string; phoneNumber:string; deliveryOption:string; deliveryAddress:string; deliveryDate:string; deliveryTime:string; paymentMethod:string; deliveryFee:number };
export function websiteOrderPayload(cart:CartItem[], delivery:Delivery, discountPercent:number) {
  const hasCake=cart.some(item=>!!item.options?.cakeType);
  return {
    phone:delivery.phoneNumber.trim(),
    deliveryFee:delivery.deliveryOption==="delivery"?Math.round(delivery.deliveryFee*100)/100:0,
    delivery:{...(delivery.email?.trim()?{email:delivery.email.trim()}:{}),deliveryOption:delivery.deliveryOption,deliveryAddress:delivery.deliveryAddress,
      deliveryDate:delivery.deliveryDate,deliveryTime:delivery.deliveryTime,paymentMethod:delivery.paymentMethod,source:"website"},
    items:cart.map(item=>{
      const {customImage,previewImage,...options}=item.options??{};
      return {id:item.id,name:item.name,quantity:item.quantity,
        price:checkoutUnitPrice(item.price,hasCake&&!item.options?.cakeType&&item.options?.productKind!=="GIFT_CARD"?discountPercent:0),
        image:typeof previewImage==="string"&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(previewImage)&&previewImage.length<=60000?previewImage:item.image,ingredient:item.ingredient??null,
        options:{...options,...(customImage?{customImageAttached:true}:{}),...(previewImage?{previewImageAttached:true}:{})}};
    }),
  };
}
