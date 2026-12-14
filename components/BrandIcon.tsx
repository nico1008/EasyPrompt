import Image from "next/image";

export function BrandIcon() {
  return <Image className="brand-icon" src="/art/brand.png" width={26} height={26} unoptimized priority alt="" />;
}
