import { useTheme } from "@/hooks/useTheme";

function App() {
  useTheme();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <h1 className="text-2xl font-bold">cc-menubar</h1>
    </main>
  );
}

export default App;
