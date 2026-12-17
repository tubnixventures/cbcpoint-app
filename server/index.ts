export default {
	fetch(request) {
		const url = new URL(request.url);

		if (url.pathname.startsWith('/api/')) {
			return Response.json(
				{
					success: false,
					message: 'Unknown app endpoint',
					error: { code: 'NOT_FOUND', details: [] },
				},
				{ status: 404 },
			);
		}
		return new Response(null, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
