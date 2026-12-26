import React from 'react';

/** Hides an optional home-screen section if it throws, so the home screen itself never breaks. */
export class SafeSection extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
    static getDerivedStateFromError() {
        return { failed: true };
    }

    state = { failed: false };

    render() {
        return this.state.failed ? null : this.props.children;
    }
}
