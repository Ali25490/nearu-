import {Shell} from "@/components/shell";import {Providers} from "@/components/providers";
export default function PlatformLayout({children}:{children:React.ReactNode}){return <Providers><Shell>{children}</Shell></Providers>}
