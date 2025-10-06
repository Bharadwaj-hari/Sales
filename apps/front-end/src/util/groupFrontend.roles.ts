// groupFrontEndRoutes.ts
 
type AccessEntry = {
  frontEndRoute: string;
  backEndRoute: string[];
};
 
type InputData = {
  role: string;
  access: AccessEntry[];
};
 
type OutputData = {
  role: string;
  frontEndRoutes: string[];
};
 
export function groupFrontEndRoutes(data: InputData): OutputData {
  const uniqueFrontEndRoutes = Array.from(
    new Set(data.access.map(entry => entry.frontEndRoute))
  );
 
  return {
    role: data.role,
    frontEndRoutes: uniqueFrontEndRoutes
  };
}
 
 