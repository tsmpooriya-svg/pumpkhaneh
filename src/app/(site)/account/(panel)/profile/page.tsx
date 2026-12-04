import type { Metadata } from "next";

import { requireCustomer } from "@/lib/customer-auth";
import { pageMetadata } from "@/lib/seo";

import { ProfileForm } from "./profile-form";

export const metadata: Metadata = pageMetadata({ title: "اطلاعات من", path: "/account/profile", noIndex: true });

export default async function AccountProfilePage() {
  const customer = await requireCustomer("/account/profile");

  return (
    <ProfileForm
      phone={customer.phone}
      initial={{
        fullName: customer.fullName === customer.phone ? "" : customer.fullName,
        email: customer.email ?? "",
        companyName: customer.companyName ?? "",
        city: customer.city ?? "",
        address: customer.address ?? "",
        postalCode: customer.postalCode ?? "",
      }}
    />
  );
}
