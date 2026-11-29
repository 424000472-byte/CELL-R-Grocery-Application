document.addEventListener('DOMContentLoaded', function () {
    const sidebarToggle = document.getElementById('sidebarToggle');
    const appSidebar = document.getElementById('appSidebar');

    if (localStorage.getItem('cellr_sidebar_collapsed') === 'true' && window.innerWidth > 992) {
        document.body.classList.add('sidebar-collapsed');
    }

    if (sidebarToggle && appSidebar) {
        sidebarToggle.addEventListener('click', function () {
            if (window.innerWidth > 992) {
                document.body.classList.toggle('sidebar-collapsed');
                localStorage.setItem(
                    'cellr_sidebar_collapsed',
                    document.body.classList.contains('sidebar-collapsed')
                );
            } else {
                appSidebar.classList.toggle('mobile-closed');
            }
        });
    }
});