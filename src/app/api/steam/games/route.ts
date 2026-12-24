import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const steamid = searchParams.get("steamid");

  if (!steamid || !/^\d{17}$/.test(steamid)) {
    return NextResponse.json({ error: "Invalid steamid parameter" }, { status: 400 });
  }

  const apiKey = process.env.STEAM_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Server missing Steam API Key" }, { status: 500 });
  }

  try {
    const response = await fetch(
      `https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/?key=${apiKey}&steamid=${steamid}&format=json&include_appinfo=1&include_played_free_games=1`
    );

    if (!response.ok) {
        throw new Error("Failed to fetch steam games");
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error al obtener la biblioteca de Steam:", error);
    return NextResponse.json({ error: "Failed to fetch steam games" }, { status: 500 });
  }
}
