export interface Link {
    href: string;
    label: string;
    external: boolean;
}

export interface LinkTable extends Link {
    description: string;
}
export interface ReciprocalLinkTable {
    label: string;
    href: string;
    image: string | null;
    comment?: string;
}

export interface ProjectMedia {
    type: "image" | "video";
    src: string;
    alt: string;
}

export interface Project {
    title: string;
    category: string;
    media: ProjectMedia[];
    description: string;
    links?: Link[];
}

export interface MediaEntry {
    title: string;
    image?: `/${string}`;
    review?: string;
}

export interface BookEntry extends MediaEntry {
    status: "unread" | "reading" | "completed";
}

export interface CognitiveResult {
    test: "WAIS-IV" | "WISC-IV";
    date: `${number}-${number}-${number}`;
    fsiq: number | null;
    vci: number | null;
    pri: number | null;
    wmi: number | null;
    psi: number | null;
}
