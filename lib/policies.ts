import type { StorefrontContent } from './storefront-content';

export type PolicySection = { heading: string; body: string[] };
export type Policy = { slug: string; title: string; intro: string; sections: PolicySection[] };

export const POLICY_LINKS = [
  { slug: 'shipping', label: 'Shipping & delivery' },
  { slug: 'refunds', label: 'Returns & refunds' },
  { slug: 'terms', label: 'Terms & conditions' },
  { slug: 'privacy', label: 'Privacy policy' },
] as const;

function contactLine(c: StorefrontContent) {
  const ways = [c.contactEmail && `email ${c.contactEmail}`, c.contactPhone && `call or WhatsApp ${c.contactPhone}`].filter(Boolean);
  return ways.length ? `Reach us any time: ${ways.join(' or ')}.` : 'Reach us through the Contact page.';
}

/** Plain-language policies for a small Indian online store, filled from the owner's business details. */
export function getPolicy(slug: string, c: StorefrontContent): Policy | null {
  const seller = c.legalName ? `${c.legalName}, trading as Zaira Modesty` : 'Zaira Modesty';
  const days = c.returnWindowDays;
  switch (slug) {
    case 'shipping':
      return {
        slug, title: 'Shipping & delivery',
        intro: 'We ship across India from our studio, packed by hand.',
        sections: [
          { heading: 'Dispatch', body: [`Orders are dispatched within ${c.dispatchTime} of payment being confirmed. Gift hampers may take a little longer as they are put together by hand.`] },
          { heading: 'Delivery time', body: [`Delivery usually takes ${c.deliveryTime} after dispatch, depending on your location. Remote areas can take longer. Delays caused by the courier, weather or public holidays are outside our control, but we will always help you follow up.`] },
          { heading: 'Delivery charges', body: ['The delivery charge for your address is shown at checkout before you pay. Orders are shipped only to addresses in India.'] },
          { heading: 'Tracking', body: ['Once your order ships we add a tracking link to it. If you ordered while signed in, you can see it under My orders in your profile.'] },
          { heading: 'Wrong address or failed delivery', body: ['Please check your address and phone number carefully. If a parcel is returned because the address was incorrect or nobody was available, we can re-ship it once the extra courier charge is paid.'] },
          { heading: 'Questions', body: [contactLine(c)] },
        ],
      };
    case 'refunds':
      return {
        slug, title: 'Returns, cancellations & refunds',
        intro: 'We want you to love what you receive. If something is not right, we will make it right.',
        sections: [
          { heading: 'Damaged, defective or wrong item', body: ['If your item arrives damaged, defective or is not what you ordered, contact us within 48 hours of delivery with your order number and a photo or unboxing video. We will send a replacement or give you a full refund, including delivery charges.'] },
          days > 0
            ? { heading: 'Changed your mind', body: [`You can request a return within ${days} days of delivery for unused items in their original condition and packaging, with tags attached. Items that have been worn, washed or altered cannot be returned, and for hygiene reasons underscarves and caps cannot be returned once opened. Return shipping for change-of-mind returns is paid by the customer unless we agree otherwise.`] }
            : { heading: 'Changed your mind', body: ['For hygiene reasons we do not accept change-of-mind returns. Damaged, defective or wrong items are always covered, as above.'] },
          { heading: 'Cancellations', body: ['You can cancel an order before it is dispatched for a full refund. Once an order has shipped it cannot be cancelled, but the returns policy above applies.'] },
          { heading: 'How refunds are paid', body: ['Approved refunds are made to the original payment method through Razorpay. Once we process a refund, banks usually take 5–7 business days to show it in your account.'] },
          { heading: 'Gift hampers', body: ['Hampers are returned or refunded as a whole set, not as individual items.'] },
          { heading: 'Contact', body: [contactLine(c)] },
        ],
      };
    case 'terms':
      return {
        slug, title: 'Terms & conditions',
        intro: `These terms apply when you use this website or buy from ${seller}. By placing an order you agree to them.`,
        sections: [
          { heading: 'Who we are', body: [`This store is run by ${seller}${c.businessAddress ? `, ${c.businessAddress}` : ''}. ${contactLine(c)}`] },
          { heading: 'Products and prices', body: ['We describe and photograph our products as accurately as we can, but colours can look slightly different on different screens. All prices are in Indian Rupees (₹) and include applicable taxes unless stated otherwise. Delivery charges are shown at checkout.', 'We may change prices or stop selling an item at any time. The price you pay is the one shown at checkout when you place your order.'] },
          { heading: 'Orders and payment', body: ['Payments are processed securely by Razorpay. We never see or store your card details. An order is confirmed only after payment is verified. If an item turns out to be unavailable after you pay, we will refund you in full.'] },
          { heading: 'Shipping, returns and refunds', body: ['Delivery, returns, cancellations and refunds are covered by our Shipping and Returns policies, which form part of these terms.'] },
          { heading: 'Your account', body: ['You can sign in with Google to save your details and see your orders. You are responsible for activity on your account; tell us if you think someone else has used it.'] },
          { heading: 'Reviews and photos', body: ['If you share a review or photo with us, you confirm it is yours and allow us to show it on this website and our social media. We may decline or remove any content.'] },
          { heading: 'Liability', body: ['To the extent allowed by law, our responsibility for any order is limited to the amount you paid for it. Nothing in these terms affects your rights under Indian consumer law.'] },
          { heading: 'Governing law', body: ['These terms are governed by the laws of India. Any dispute will be handled by the courts with jurisdiction where the seller is based.'] },
        ],
      };
    case 'privacy':
      return {
        slug, title: 'Privacy policy',
        intro: 'We collect only what we need to run the store and deliver your orders, and we never sell your data.',
        sections: [
          { heading: 'What we collect', body: ['When you sign in with Google: your name, email address and profile photo. When you add them: your phone number, birthday and delivery addresses. When you order: the items, amounts and the delivery address for that order.'] },
          { heading: 'Payments', body: ['Payments are handled by Razorpay. Your card, UPI and bank details go directly to Razorpay and are never stored by us. We keep only the payment reference and status.'] },
          { heading: 'How we use it', body: ['To process and deliver your orders, contact you about them, show your order history and saved details, and improve the store. We do not send marketing messages unless you ask to receive them.'] },
          { heading: 'Who we share it with', body: ['Only the services that make the store work: Razorpay (payments), our courier partners (your name, phone and address for delivery), Supabase (secure database hosting), Vercel (website hosting) and Google (sign-in). We do not sell or rent your information.'] },
          { heading: 'Cookies', body: ['We use essential cookies to keep you signed in and remember your bag. We do not use advertising cookies.'] },
          { heading: 'Your choices', body: ['You can view and update your profile and addresses at any time. To delete your account and personal data, contact us and we will do it, except for order records we must keep for tax and legal reasons.'] },
          { heading: 'Contact', body: [`Questions about your data: ${contactLine(c)}`] },
        ],
      };
    default:
      return null;
  }
}
