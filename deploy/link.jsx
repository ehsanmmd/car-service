export default function Link({ href, replace, prefetch, scroll, ...props }) {
  return (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        if (
          !replace ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        history.replaceState(null, "", href);
        window.dispatchEvent(new Event("popstate"));
      }}
    />
  );
}
