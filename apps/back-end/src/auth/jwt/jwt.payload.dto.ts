export interface JwtPayload {
    user_id: string,
    first_name: string,
     last_name: string,
     email: string,
     role:string;
     featureAccesses: any[]
}
