import Head from "next/head";
import ViceHome from "../components/vice/ViceHome";

export default function Home() {
  return (
    <>
      <Head>
        <title>Abdallah Zaher — Creative Full-Stack Engineer</title>
        <meta
          name="description"
          content="Abdallah Zaher is a Dubai-based full-stack engineer building web, mobile and AI products."
        />
        <meta
          property="og:title"
          content="Abdallah Zaher — Creative Full-Stack Engineer"
        />
        <meta
          property="og:description"
          content="Missions in web, mobile and AI, built end to end by Abdallah Zaher."
        />
        <meta
          property="og:url"
          content="https://abdallahzaher2022.vercel.app/"
        />
        <link rel="canonical" href="https://abdallahzaher2022.vercel.app/" />
        <meta name="theme-color" content="#0b0612" />
      </Head>
      <ViceHome />
    </>
  );
}
