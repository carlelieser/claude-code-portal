<script lang="ts">
	import "./layout.css";
	import favicon from "$lib/assets/favicon.svg";
	import { ModeWatcher } from "mode-watcher";
	import { page } from "$app/state";
	import * as Sidebar from "$lib/components/ui/sidebar";
	import * as Breadcrumb from "$lib/components/ui/breadcrumb";
	import { Separator } from "$lib/components/ui/separator";
	import AppSidebar from "$lib/components/app-sidebar.svelte";

	let { children } = $props();

	const meta = $derived(page.data.meta);
</script>

<ModeWatcher />
<svelte:head>
	<link rel="icon" href={favicon} />
	{#if meta?.title}
		<title>{meta.title} | Claude Portal</title>
	{:else}
		<title>Claude Portal</title>
	{/if}
</svelte:head>

<Sidebar.Provider>
	<AppSidebar />
	<Sidebar.Inset class="flex flex-col h-screen overflow-hidden">
		<header class="sticky top-0 bg-background z-10 flex h-16 shrink-0 items-center gap-4 border-b px-4">
			<Sidebar.Trigger />
			<Separator orientation="vertical" class="h-4" />

			{#if meta?.breadcrumbs && meta.breadcrumbs.length > 0}
				<Breadcrumb.Root>
					<Breadcrumb.List>
						{#each meta.breadcrumbs as crumb, i}
							<Breadcrumb.Item>
								{#if crumb.href && i < meta.breadcrumbs.length - 1}
									<Breadcrumb.Link href={crumb.href}>{crumb.label}</Breadcrumb.Link>
								{:else}
									<Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
								{/if}
							</Breadcrumb.Item>
							{#if i < meta.breadcrumbs.length - 1}
								<Breadcrumb.Separator />
							{/if}
						{/each}
					</Breadcrumb.List>
				</Breadcrumb.Root>
			{:else if meta?.title}
				<h1 class="text-lg font-semibold">{meta.title}</h1>
			{/if}
		</header>

		<main class="flex-1 size-full p-0 overflow-hidden flex flex-col">
			{@render children()}
		</main>
	</Sidebar.Inset>
</Sidebar.Provider>
