export type Role="user"|"business_owner"|"business_manager"|"moderator"|"admin";
export type Business={id:string;name:string;slug:string;category:string;description:string|null;address:string;latitude:number|null;longitude:number|null;price_level:number|null;status:string;verification_status:string;created_at:string;};
export type Offer={id:string;business_id:string;title:string;description:string|null;discount_text:string;starts_at:string;ends_at:string;status:string;businesses?:{name:string;address:string}|null};
export type Event={id:string;title:string;description:string|null;category:string;venue:string;address:string;starts_at:string;ends_at:string|null;organizer_id:string;status:string};
