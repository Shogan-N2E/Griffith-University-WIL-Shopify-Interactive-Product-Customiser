import { useLoaderData } from "@remix-run/react";
import { getProductById } from "../designer/designer/utils/PrismaFetch";
import CustomiserApp from "../customiser/CustomiserApp";


export async function loader({ params }) {
  const prismaData = await getProductById(Number(params.id));
  return { prismaData };
}

export default function AdminCustomiserRoute() {
  const { prismaData } = useLoaderData();
  return <CustomiserApp prismaData={prismaData} />;
}