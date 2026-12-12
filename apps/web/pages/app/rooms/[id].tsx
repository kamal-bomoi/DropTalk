import { api } from "../../../lib/api";
import { ss_query } from "../../../utils/ss-query";

export { RoomPage as default } from "../../../modules/room/room-page";

// biome-ignore lint/style/useNamingConvention: Nextjs specific
export const getServerSideProps = ss_query(async ({ params }) => {
  const id = typeof params?.id === "string" ? params.id : "";

  return {
    props: {
      room: (await api.get(`/rooms/${id}`)).data
    }
  };
});
