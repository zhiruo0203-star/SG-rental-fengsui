"use client";

import { useRouter } from "next/navigation";
import { PropertyForm } from "@/components/PropertyForm";
import { api } from "@/lib/client";
import type { Property, PropertyInput } from "@/lib/types";

export default function NewPropertyPage() {
  const router = useRouter();
  return (
    <main className="page">
      <div className="hero">
        <div>
          <h1>新增房源</h1>
          <p>先记下名称、门牌、租金和地铁，看完再补优点、缺点和户型图。</p>
        </div>
      </div>
      <PropertyForm
        submitLabel="保存到清单"
        onSubmit={async (value: PropertyInput) => {
          const data = await api<{ property: Property }>("/api/properties", {
            method: "POST",
            body: JSON.stringify(value),
          });
          router.push(`/properties/${data.property.id}`);
        }}
      />
    </main>
  );
}
